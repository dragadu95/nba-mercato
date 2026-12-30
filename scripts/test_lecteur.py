# -*- coding: utf-8 -*-
"""Essai réel du lecteur intégré : mêmes paramètres que le site, depuis l'origine https://pickandscroll.fr
(la page d'essai est servie par interception, rien n'est publié). Pour chaque vidéo : lecture muette de quelques
secondes, code d'erreur de l'IFrame Player API et message affiché par YouTube. Une vidéo témoin, intégrable
partout, distingue un refus des ayants droit d'une panne de l'environnement d'essai.

  python3 scripts/test_lecteur.py chromium|webkit|firefox
"""
import json, re, sys, datetime as dt
from pathlib import Path
from playwright.sync_api import sync_playwright

ICI = Path(__file__).resolve().parent
sys.path.insert(0, str(ICI))
import videos as V

RACINE = ICI.parent
TEMOIN = ("M7lc1UVf-VE", "témoin (vidéo de démonstration de l'API YouTube)")
ORIGINE = "https://pickandscroll.fr"
HOTES = {"nocookie": "https://www.youtube-nocookie.com", "youtube": "https://www.youtube.com"}


def liste():
    """Jusqu'à 6 résumés de match récents, puis une vidéo ordinaire de chaque chaîne autorisée."""
    A = json.loads((RACINE / V.ARCHIVE).read_text(encoding="utf-8"))["videos"]
    res = sorted((v for v in A if v.get("match")), key=lambda v: v["match"], reverse=True)[:6]
    L = [(v["youtubeId"], f"résumé · {v['chaine']} · {v['match']}") for v in res]
    limite = dt.datetime.now(dt.timezone.utc) - dt.timedelta(days=V.JOURS)
    for c in V.CHAINES:
        flux, err = V.flux(c, limite)
        autre = next((v for v in flux or [] if not V.resume_de_match(v["titre"])), None)
        if autre:
            L.append((autre["youtubeId"], f"autre · {c['nom']}"))
        else:
            print(f"sans vidéo ordinaire : {c['nom']} {err}")
    return [TEMOIN] + L


def page_essai():
    html = (RACINE / "index.html").read_text(encoding="utf-8")
    metas = "".join(m for m in re.findall(r"<meta[^>]+>", html) if 'name="referrer"' in m or "Content-Security-Policy" in m)
    return f'<!doctype html><html lang="fr"><head><meta charset="utf-8">{metas}</head><body></body></html>'


JS = """async ([id, hote]) => {
  if (!window.YT || !window.YT.Player) await new Promise((ok, ko) => { window.onYouTubeIframeAPIReady = ok;
    const s = document.createElement("script"); s.src = "https://www.youtube.com/iframe_api"; s.onerror = ko; document.head.append(s); });
  document.body.innerHTML = "";
  const f = document.createElement("iframe"); f.referrerPolicy = "strict-origin-when-cross-origin";
  f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen"; f.width = 360; f.height = 203;
  f.src = hote + "/embed/" + id + "?autoplay=1&rel=0&playsinline=1&enablejsapi=1&origin=" + encodeURIComponent(location.origin);
  document.body.append(f);
  return await new Promise(fin => { const r = { pret: false, code: null, etats: [], duree: 0 };
    new YT.Player(f, { events: {
      onReady: e => { r.pret = true; e.target.mute(); e.target.playVideo(); r.duree = Math.round(e.target.getDuration() || 0); },
      onError: e => { r.code = e.data; setTimeout(() => fin(r), 1500); },
      onStateChange: e => { r.etats.push(e.data); if (e.data === 1) { r.duree = Math.round(e.target.getDuration() || 0); setTimeout(() => { e.target.pauseVideo(); fin(r); }, 2500); } } } });
    setTimeout(() => fin(r), 15000); });
}"""


def message(page):
    """Texte d'erreur affiché par le lecteur lui-même."""
    for f in page.frames:
        if "/embed/" not in f.url:
            continue
        try:
            t = f.evaluate("() => [...document.querySelectorAll('.ytp-error-content-wrap-reason, .ytp-error-content-wrap-subreason')].map(e => e.innerText.trim()).filter(Boolean).join(' | ')")
        except Exception:
            t = ""
        if t:
            return t.replace("\n", " ")[:200]
    return ""


def main(moteur):
    with sync_playwright() as p:
        b = getattr(p, moteur).launch(**({"args": ["--autoplay-policy=no-user-gesture-required"]} if moteur == "chromium" else {}))
        options = dict(p.devices["iPhone 14"]) if moteur == "webkit" else {}
        options.pop("default_browser_type", None)
        ctx = b.new_context(locale="fr-FR", timezone_id="Europe/Paris", **options)
        ctx.route(ORIGINE + "/__essai-lecteur", lambda r: r.fulfill(content_type="text/html", body=page_essai()))
        for vid, quoi in liste():
            for nom, hote in HOTES.items():
                page = ctx.new_page()
                try:
                    page.goto(ORIGINE + "/__essai-lecteur")
                    r = page.evaluate(JS, [vid, hote])
                    r["message"] = message(page)
                except Exception as e:
                    r = {"panne": str(e).split("\n")[0][:160]}
                page.close()
                lit = 1 in r.get("etats", [])
                print("ESSAI " + json.dumps({"moteur": moteur, "hote": nom, "id": vid, "quoi": quoi, "lecture": lit, **r}, ensure_ascii=False), flush=True)
        b.close()


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "chromium")
