"""Prononciation américaine des noms propres pour la voix française (Piper) : on réécrit chaque nom comme il se dit.
Ajouter une ligne suffit : « Nom écrit » : « comment le dire en lettres françaises »."""
import re

D = {
    # villes et équipes
    "Las Vegas": "Lasse Végasse", "Seattle": "Siatel", "Los Angeles": "Losse Anjeleusse", "New York": "Niou Yorke", "New Orleans": "Niou Orlinnze",
    "Oklahoma City": "Oklahoma Citi", "Golden State": "Gaulden Stéïte", "San Antonio": "Sane Antonio", "Philadelphia": "Filadelfia", "Phoenix": "Fînixe",
    "Miami": "Maïami", "Boston": "Bosstone", "Brooklyn": "Broukline", "Cleveland": "Clivelande", "Dallas": "Dalasse", "Denver": "Dènveur", "Detroit": "Ditroïte",
    "Houston": "Hiouston", "Memphis": "Memfisse", "Milwaukee": "Milwoki", "Portland": "Portelande", "Utah": "Youtah", "Washington": "Ouachigntone",
    "Charlotte": "Charlotte", "Sacramento": "Sacramento", "Minnesota": "Minnésota", "Indiana": "Indiana", "Orlando": "Orlando", "Toronto": "Toronto", "Atlanta": "Atlanta",
    "Spurs": "Speurze", "Lakers": "Léïkeurze", "Celtics": "Seltixe", "Warriors": "Ouarioorze", "Knicks": "Nixe", "Nets": "Nètse", "Sixers": "Sixeurze", "Heat": "Hitte",
    "Bulls": "Boulze", "Bucks": "Beuxe", "Pacers": "Péïceurze", "Pistons": "Pistonnze", "Hawks": "Hauxe", "Hornets": "Hornètse", "Magic": "Madjique", "Wizards": "Ouizeurdze",
    "Raptors": "Raptorze", "Pelicans": "Pélicanze", "Grizzlies": "Grizliz", "Timberwolves": "Timbeur-ououlvze", "Wolves": "Ououlvze", "Thunder": "Teunndeur", "Jazz": "Djazze",
    "Kings": "Kingze", "Clippers": "Clipeurze", "Nuggets": "Neguètse", "Blazers": "Bléïzeurze", "Suns": "Seunnze", "Rockets": "Rokètse", "Mavericks": "Mavriqueze", "Cavs": "Cavse",
    "Pick and Scroll": "Pique ènde Scrôl", "NBA": "Ènne Bi Éï", "brief": "brîfe", "Brief": "Brîfe", "ESPN": "Eu Esse Pé Ènne", "All-Star": "Aule-Starre", "play-offs": "pléï-offse", "playoffs": "pléï-offse", "Cup": "Keupe", "The Athletic": "Zi Athlétique",
    "ClutchPoints": "Cleutche Poïntse", "Hoops Rumors": "Houpse Roumeurze",
    # joueurs et personnalités (prénoms et noms)
    "Wembanyama": "Vembanyama", "Tatum": "Téïteum", "Jayson": "Djéïsone", "Jaylen": "Djéïlenne", "Davis": "Dévisse", "Anthony": "Anthoni", "Dylan": "Dilane", "Harper": "Harpeur",
    "Stephen": "Stivenne", "Curry": "Keuri", "Nikola": "Nikola", "Jokic": "Yokitche", "Jokić": "Yokitche", "Cooper": "Couper", "Stephon": "Stéfone", "Castle": "Cassel", "Jalen": "Djaleune",
    "Brunson": "Breunsone", "Trey": "Tréï", "Murphy": "Meurfi", "Karl-Anthony": "Carl Anthoni", "Towns": "Taounze", "Julius": "Djoulieusse", "Randle": "Randeul",
    "Giannis": "Yannisse", "Antetokounmpo": "Antétokounmpo", "Michael": "Maïkeul", "Porter": "Porteur", "Scottie": "Scotti", "Barnes": "Barnze", "Alperen": "Alpérène",
    "Sengun": "Chenngoune", "Naz": "Naze", "Reid": "Ride", "Dejounte": "Dédjaounte", "Murray": "Meurré", "Tyrese": "Taïrice", "Haliburton": "Halibeurtone", "James": "Djéïmse",
    "Harden": "Hardeune", "Donovan": "Donovane", "Mitchell": "Mitchèle", "Tobias": "Tobaïasse", "Harris": "Haririse", "De'Aaron": "Dé Aaronne", "Fox": "Foxe", "Keldon": "Kèldone",
    "Johnson": "Djonnsone", "Cam": "Came", "Spencer": "Spènnceur", "RJ": "Ar Djéï", "Barrett": "Barète", "Green": "Grine", "Brook": "Brouk", "Lopez": "Lôpèze", "Jamal": "Djamale",
    "Deni": "Dénni", "Luka": "Louka", "Doncic": "Dontchitche", "Dončić": "Dontchitche", "Austin": "Aostine", "Reaves": "Rivze", "Herbert": "Heurbeurte", "Jones": "Djonnze",
    "Cade": "Kéïde", "Cunningham": "Keuningueme", "LeBron": "Lebrone", "Bennedict": "Bénédikte", "Jarrett": "Djarète", "Allen": "Alène", "Jordan": "Djordane", "Poole": "Poule",
    "Domantas": "Domantasse", "Sabonis": "Sabonisse", "Rudy": "Roudi", "Gobert": "Gobère", "Kyrie": "Kaïri", "Irving": "Eurvinngue", "Ja": "Djâ", "Morant": "Morante", "Daniel": "Dannieul",
    "Gafford": "Gaffeurde", "Evan": "Évanne", "Mobley": "Mobli", "Devin": "Dévine", "Booker": "Bouqueur", "Jaren": "Djaréne", "Jackson": "Djaksone", "Mikal": "Mikale", "Bridges": "Bridjize",
    "Kevin": "Kévine", "Durant": "Dureante", "Bam": "Bamme", "Adebayo": "Adébaïo", "Norman": "Norméne", "Powell": "Paouel", "LaMelo": "Lamélo", "Ball": "Baule", "Lauri": "Laori",
    "Markkanen": "Markanène", "Cedric": "Cèdrique", "Coward": "Couarde", "Egor": "Igor", "Zion": "Zaïone", "Williamson": "Williamseune", "Kawhi": "Kawaï", "Leonard": "Lénarde",
    "Payton": "Péïtone", "Kristaps": "Kristapse", "Porzingis": "Porzingisse", "Porziņģis": "Porzingisse", "Aaron": "Èrone", "Wiggins": "Ouiguinnze", "Joan": "Djoane", "Beringer": "Béringueur",
    "Duren": "Dioureune", "Gordon": "Gordone", "Cameron": "Camerone", "Joel": "Djoël", "Embiid": "Embide", "Miles": "Maïlze", "McBride": "Mac Braïde", "Jarace": "Djarasse",
    "Walker": "Ouoqueur", "Damian": "Dèmienne", "Lillard": "Lilarde", "Amen": "Amène", "Thompson": "Tomsone", "Klay": "Kléï", "Trae": "Tréï", "Young": "Yeunng", "Keyonte": "Kiyonte",
    "George": "Djorge", "Derrick": "Dèrique", "White": "Ouaïte", "Alex": "Alèxe", "Sarr": "Sarre", "Mikel": "Maïkeul", "Brown": "Braoune", "Daniss": "Danisse", "Jenkins": "Djenkinse",
    "Peyton": "Péïtone", "Watson": "Ouatsone", "Shai": "Chaï", "Gilgeous-Alexander": "Guilgeousse Alexandeur", "Bilal": "Bilale", "Coulibaly": "Coulibali", "OG": "Ô Djî",
    "Anunoby": "Anounobi", "Dillon": "Dilone", "Brooks": "Brouksse", "Zach": "Zaque", "Edey": "Idi", "Tyler": "Taïleur", "Herro": "Hérô", "DeMar": "Démar", "DeRozan": "Déroussane",
    "Siakam": "Siakame", "Robinson": "Robinnsone", "Ty": "Taï", "Jerome": "Djérome", "Mohamed": "Mohamède", "Draymond": "Drémonde", "Ryan": "Raïane", "Rollins": "Rolinnze",
    "P.J.": "Pi Djéï", "Jimmy": "Djimi", "Butler": "Beutleur", "Darryn": "Dareune", "Peterson": "Pitirsone", "Andre": "Andréï", "Drummond": "Dreumonde", "Yves": "Ive",
    "Day'Ron": "Déïronne", "Sharpe": "Charpe", "Ben": "Bène", "Sheppard": "Chèpardde", "Isaac": "Aïzaque", "Rui": "Roui", "Hachimura": "Hatchimoura", "Suggs": "Seugze", "Maxey": "Maxi",
    "Baylor": "Béïleur", "Scheierman": "Chaïermane", "AJ": "Éï Djéï", "Dybantsa": "Dibantsa", "Dean": "Dine", "Wade": "Ouéïde", "Keegan": "Kigane", "Kingston": "Kinnstone",
    "Flemings": "Flémingze", "Carter": "Carteur", "Bryant": "Braïante", "Darius": "Daraïeusse", "Garland": "Garlande", "Brandon": "Brandone", "Ingram": "Inngrame", "Matas": "Matasse",
    "Buzelis": "Bouzélisse", "Acuff": "Aqueuffe", "LaVine": "Lavine", "Ivica": "Ivitsa", "Zubac": "Zoubatsse", "Ausar": "Aosare", "Onyeka": "Onyéka", "Okongwu": "Okonngwou",
    "Yaxel": "Yaxèle", "Lendeborg": "Lèndeborg", "Bones": "Bonnze", "Hyland": "Haïlande", "Jonathan": "Djonathane", "Kuminga": "Kouminnga", "Ayo": "Aïyo", "Dosunmu": "Dossounmou",
    "Jaime": "Djéïme", "Jaquez": "Hakèze", "Julian": "Djoulienne", "Strawther": "Strotheur", "Love": "Leuve", "Paul": "Pole", "Terance": "Téranse", "Mann": "Mane",
    "Strus": "Strousse", "Max": "Maxe", "Cisse": "Cissé", "Christian": "Christiane", "Clark": "Clarque", "Siegel": "Sigueul", "Brett": "Brète", "Friedell": "Friedèle", "Nick": "Nique",
    "Stein": "Staïne", "Fischer": "Fichère", "Charania": "Charania", "Shams": "Chamze", "Marc": "Marque",
}
_K = sorted(D, key=len, reverse=True)
_RX = re.compile(r"(?<![\w\u00C0-\u024F'’-])(" + "|".join(re.escape(k) for k in _K) + r")(?![\w\u00C0-\u024F-])")


def prononcer(t):
    return _RX.sub(lambda m: D[m.group(1)], t)


def inconnus(t):
    """Mots à majuscule au milieu d'une phrase que le dictionnaire ne connaît pas : à vérifier à l'oreille."""
    vus = set()
    for m in re.finditer(r"(?<=[a-zàâçéèêëîïôûùüÿ,;:] )([A-ZÀ-Ý][\w'’\-]+)", t):
        w = m.group(1)
        if w not in D and w not in vus:
            vus.add(w)
    return sorted(vus)
