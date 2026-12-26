"""Capture ponctuelle d'une soirée en direct (matchs + statistiques BALLDONTLIE) pour tester le mode Live."""
import json,os,time,datetime,subprocess,urllib.request,urllib.parse,zoneinfo
K=os.environ["BALLDONTLIE_KEY"]
def appel(ch,q):
    r=urllib.request.Request("https://api.balldontlie.io/v1/"+ch+"?"+urllib.parse.urlencode(q),headers={"Authorization":K})
    with urllib.request.urlopen(r,timeout=30) as f: return json.load(f)
os.makedirs("captures",exist_ok=True)
j=datetime.datetime.now(zoneinfo.ZoneInfo("America/New_York")); jours=[(j-datetime.timedelta(days=1)).date().isoformat(),j.date().isoformat()]
for n in range(45):
    t=datetime.datetime.now(datetime.timezone.utc).strftime("%H%M%S"); snap={"quand":t}
    try:
        snap["games"]=appel("games",[("dates[]",d) for d in jours]+[("per_page",100)])["data"]
        ids=[g["id"] for g in snap["games"] if g.get("period",0)>0 and str(g["date"])[:10]==max(str(x["date"])[:10] for x in snap["games"] if x.get("period",0)>0)]
        stats,cur=[],None
        for _ in range(8):
            if not ids: break
            time.sleep(2); r=appel("stats",[("game_ids[]",i) for i in ids]+[("per_page",100)]+([("cursor",cur)] if cur else []))
            stats+=r["data"]; cur=(r.get("meta") or {}).get("next_cursor")
            if not cur: break
        snap["stats"]=stats
    except Exception as e:
        snap["erreur"]=repr(e)
    json.dump(snap,open(f"captures/{t}.json","w"),ensure_ascii=False,separators=(",",":"))
    print(t,len(snap.get("games",[])),len(snap.get("stats",[])),snap.get("erreur",""),flush=True)
    if n%4==0:
        subprocess.run("git add captures && git commit -qm capture && git push -q origin HEAD:live-capture",shell=True)
    if snap.get("erreur","").find("401")>=0: break
    time.sleep(120)
subprocess.run("git add captures && git commit -qm capture && git push -q origin HEAD:live-capture",shell=True)
