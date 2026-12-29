"""Turns the raw download of a city centre into public/maps/<city>.map and src/world/<city>/places.json.

Streets become a graph, buildings become simple prisms, parks and squares a ground picture, and the heights a smooth grid.
Setup: uv pip install numpy scipy pillow     Usage: python -I build.py athens|thessaloniki|serres|xanthi|istanbul|moscow <dir from fetch.sh> <project folder> [streets]
With "streets" it only writes the names of the streets, public/maps/<city>.streets.
"""
import glob, gzip, json, math, os, random, re, struct, sys
from collections import Counter, defaultdict
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

NAME, SRC, ROOT = sys.argv[1:4]; ONLY = sys.argv[4:]; SIZE = 5120; HALF = SIZE / 2
LAT, LON, MLAT, MLON = dict(athens=(37.9760, 23.7330, 110996., 87860.), thessaloniki=(40.6335, 22.9480, 111048., 84600.), serres=(41.0880, 23.5395, 111056., 84023.), xanthi=(41.1370, 24.8870, 111056., 83961.), istanbul=(41.0190, 28.9775, 111056., 84133.), moscow=(55.7500, 37.6200, 111340., 62653.), tbilisi=(41.6950, 44.8000, 111070., 83257.), dubai=(25.2150, 55.2800, 110790., 100790.), mumbai=(18.9400, 72.8290, 110691., 105330.), shanghai=(31.2380, 121.4950, 110874., 95266.), tokyo=(35.6640, 139.7235, 110953., 90545.), sydney=(-33.8620, 151.2120, 110920., 92534.), antarctica=(-77.8460, 166.6700, 111644., 23512.5), rio=(-22.9560, -43.1800, 110743., 102556.), sanfrancisco=(37.8040, -122.4520, 110993., 88066.),
    newyork=(40.7500, -73.9850, 111049., 84452.), london=(51.5055, -0.1095, 111258., 69432.), paris=(48.8600, 2.3200, 111207., 73377.), capetown=(-33.9280, 18.4180, 110921., 92463.), nairobi=(-1.2900, 36.8200, 110575., 111291.), cairo=(29.9830, 31.1480, 110852., 96503.),
    harbour=(0., 0., 111000., 111000.), factory=(0., 0., 111000., 111000.), capital=(0., 0., 111000., 111000.))[NAME]  # the last three are invented: theirs.py
OLDER = ("athens", "thessaloniki", "serres", "xanthi", "istanbul", "moscow")  # their maps are left as they were published
xy = lambda la, lo: ((lo - LON) * MLON, (LAT - la) * MLAT)  # x east, z south
load = lambda n: json.load(open(f"{SRC}/osm/{n}.json"))["elements"]
R, A, B = load("roads"), load("areas"), load("buildings"); rnd = random.Random(21)
geo = lambda e: [xy(p["lat"], p["lon"]) for p in e["geometry"]]
inside = lambda p, m=6: abs(p[0]) < HALF - m and abs(p[1]) < HALF - m

CITY = dict(
    athens=lambda: dict(
        stately=("theatre", "university"), skip={910010406, 910010334, 27917370, 175107932, 442128059, 12352551, 12352555, 694700578, 82126896, 13249184},  # modelled by hand in landmarks.ts
        old=[(xy(37.9728, 23.7292), 330), (xy(37.9756, 23.7268), 190), (xy(37.9716, 23.7300), 200)], core=(xy(37.9800, 23.7310), 700),
        rock=4423249, clear=[(-715, 480, 40), (*xy(37.97083, 23.72444), 46), (915, -640, 50)],  # the Acropolis, the theatre and the chapel on Lycabettus are built by hand
        open=[(-590, 480, 190), (-15, 740, 85), (-985, 930, 24), (-106, -1448, 26), (747, 909, 120), (1059, -770, 16), (936, -628, 20), (123, 58, 24)],  # monuments and places to fight
        ramp=(-850, 484, 134, -10), marble=((-856, 484), (-700, 472)),  # the way up to the Acropolis
        views=((-925, 868, -560, 485, 260, 9), (936, -628, -560, 485, 170, 12)),  # from Philopappou and Lycabettus to the Acropolis
        hoods=[("syntagma", "Syntagma", 37.9757, 23.7340), ("plaka", "Plaka", 37.9735, 23.7300), ("monastiraki", "Monastiraki", 37.9768, 23.7255), ("thiseio", "Thiseio", 37.9757, 23.7185), ("kerameikos", "Kerameikos", 37.9795, 23.7165), ("omonia", "Omonia", 37.9842, 23.7280), ("exarcheia", "Exarcheia", 37.9862, 23.7345), ("kolonaki", "Kolonaki", 37.9785, 23.7425), ("koukaki", "Koukaki", 37.9640, 23.7240), ("pagrati", "Pagrati", 37.9685, 23.7475), ("neoskosmos", "Neos Kosmos", 37.9600, 23.7300), ("petralona", "Petralona", 37.9685, 23.7110), ("metaxourgeio", "Metaxourgeio", 37.9850, 23.7205), ("kypseli", "Kypseli", 37.9960, 23.7360), ("ilisia", "Ilisia", 37.9765, 23.7545), ("gyzi", "Gyzi", 37.9890, 23.7475)], nobox=("plaka", "metaxourgeio", "gyzi"),
        shapes=dict(rock=(4423249, "A", 1.5), stadium=(19023844, "A", 1.5), parthenon=(910010406, "B", .8), erechtheion=(910010334, "B", .8), propylaia=(12352555, "B", 2), hephaestus=(27917370, "B", .8), odeon=(13249184, "B", 1.5), zeus=(63765671, "A", .8), arch=(175107932, "B", .5), philopappos=(442128059, "B", .5), parliament=(2150086, "B", 2), zappeion=(9919585, "B", 2), museum=(2828, "B", 2)),
        points=(("chapel", 37.98187, 23.74310), ("syntagma", 37.97555, 23.73475), ("omonia", 37.98413, 23.72801), ("areopagus", 37.97225, 23.72362), ("garden", 37.97310, 23.73700), ("philopappou", 37.96735, 23.72130))),
    thessaloniki=lambda: dict(
        strict=True, stately=(), skip={730026417, 59559434, 135678907, 59717047, 27715355, 27406327, 19804199, 50445383},
        old=[(xy(40.6418, 22.9530), 420), (xy(40.6410, 22.9480), 260), (xy(40.6402, 22.9575), 230), (xy(40.6354, 22.9366), 120)], core=(xy(40.6340, 22.9440), 950),
        sea=(40.6240, 22.9280), clear=[],
        open=[(*xy(40.62638, 22.94838), 34), (*xy(40.62189, 22.95144), 26), (*xy(40.63331, 22.95291), 34), (*xy(40.6322, 22.9518), 14), (*xy(40.6247, 22.9502), 22)],
        views=((*xy(40.62560, 22.94945), *xy(40.62638, 22.94838), 140, 12),),  # along the promenade to the White Tower
        hoods=[("aristotelous", "Aristotelous", 40.6330, 22.9412), ("lefkospyrgos", "White Tower", 40.6272, 22.9495), ("ladadika", "Ladadika", 40.6357, 22.9372), ("vardaris", "Vardaris", 40.6410, 22.9350), ("rotonda", "Rotonda", 40.6335, 22.9530), ("navarinou", "Navarinou", 40.6308, 22.9490), ("anopoli", "Ano Poli", 40.6412, 22.9520), ("kastra", "Kastra", 40.6432, 22.9580), ("agiosdimitrios", "Agios Dimitrios", 40.6388, 22.9465), ("sykies", "Sykies", 40.6490, 22.9535), ("neapoli", "Neapoli", 40.6535, 22.9420), ("ampelokipoi", "Ampelokipoi", 40.6540, 22.9240), ("xirokrini", "Xirokrini", 40.6470, 22.9310), ("evangelistria", "Evangelistria", 40.6365, 22.9590), ("sarantaekklisies", "Saranta Ekklisies", 40.6318, 22.9650), ("triandria", "Triandria", 40.6225, 22.9695), ("toumba", "Toumba", 40.6165, 22.9735), ("faliro", "Faliro", 40.6195, 22.9560)], nobox=("ladadika", "xirokrini", "evangelistria"),
        shapes=dict(tower=(730026417, "B", .8), rotunda=(59559434, "B", .8), arch=(135678907, "B", .5), ote=(59717047, "B", .5), sofia=(27715355, "B", .8), demetrios=(27406327, "B", .8), trigonion=(19804199, "B", .5), chalkeon=(50445383, "B", .5)),
        points=(("umbrellas", 40.62189, 22.95144), ("alexander", 40.6247, 22.9502), ("aristotelous", 40.63255, 22.94095), ("lookout", 40.62560, 22.94945))),
    serres=lambda: dict(
        strict=True, stately=(), skip={691269235, 181929492, 382689465, 182081291, 183486465, 788544959, 1626839},
        old=[(xy(41.0945, 23.5530), 330), (xy(41.0965, 23.5475), 260), (xy(41.0935, 23.5575), 220)], core=(xy(41.0898, 23.5495), 560), low=(xy(41.0895, 23.5490), 900), clear=[],
        circuit={243154734, 243208935, 183479010, 243208934},  # the race track, without these: the pit lane and the short cuts
        open=[(885, -345, 46), (926, -1048, 34), (985, -1010, 40), (-1040, -73, 60), (590, 372, 75), (829, -324, 24), (1196, -4, 26)],
        views=(), hoods=[("kentro", "Kentro", 41.09178, 23.55045), ("imaret", "Imaret", 41.09056, 23.54481), ("anokamenikia", "Ano Kamenikia", 41.08867, 23.53938), ("kallithea", "Kallithea", 41.09343, 23.54644), ("anargyroi", "Agioi Anargyroi", 41.09617, 23.55841), ("timiosstavros", "Timios Stavros", 41.08704, 23.5496), ("agiosantonios", "Agios Antonios", 41.09324, 23.55478), ("katokamenikia", "Kato Kamenikia", 41.08382, 23.53938), ("vyzantio", "Vyzantio", 41.08635, 23.54169), ("ionia", "Ionia", 41.07899, 23.54627), ("sarantamartyres", "Saranta Martyres", 41.07933, 23.55561), ("omonoia", "Omonoia", 41.0812, 23.53179), ("sigis", "Sigis", 41.09102, 23.56447), ("profitisilias", "Profitis Ilias", 41.08869, 23.55641), ("makedonomachon", "Makedonomachon", 41.08371, 23.55406)], nobox=("kallithea", "agiosantonios", "vyzantio"),
        shapes=dict(koulas=(691269235, "B", .5), bezesteni=(181929492, "B", .8), tzincirli=(382689465, "B", .8), cathedral=(182081291, "B", .8), theodoroi=(183486465, "B", .8), stadium=(1626839, "B", 1.5)),
        points=(("eleftherias", 41.09109, 23.5501), ("station", 41.07395, 23.53626), ("mehmet", 41.09158, 23.5596))),
    xanthi=lambda: dict(
        strict=True, stately=(), skip={1593559262, 329731974, 1238260440, 732585633, 732585634, 142866273},
        old=[(xy(41.14420, 24.88724), 470), (xy(41.14479, 24.89191), 260)], core=(xy(41.13646, 24.88771), 420), low=(xy(41.13700, 24.88819), 950), clear=[],
        open=[(35, -290, 30), (69, -896, 24), (587, -779, 80), (485, 93, 60), (-504, 917, 45), (-14, -173, 45), (-321, -1383, 45), (496, 1440, 40), (75, -800, 18)],
        views=(), hoods=[("oldtown", "Old Town", 41.14384, 24.88724), ("samakov", "Samakov", 41.14479, 24.89191), ("dimokratias", "Dimokratias Square", 41.13925, 24.88771), ("chinar", "Chinar", 41.13880, 24.89367), ("tobacco", "Tobacco Quarter", 41.13268, 24.89093), ("eleftherias", "Eleftherias Square", 41.13601, 24.88724), ("metamorfosi", "Metamorfosi", 41.12926, 24.88176), ("station", "Station", 41.12502, 24.89260), ("chrysa", "Chrysa", 41.13268, 24.86794), ("neapoli", "Neapoli", 41.12366, 24.86338), ("drosero", "Drosero", 41.13130, 24.90758), ("campus", "University Campus", 41.14600, 24.91380)], nobox=(),
        shapes=dict(clock=(1593559262, "B", .2), prodromos=(329731974, "B", .8), mansion=(1238260440, "B", .5), chinar=(732585633, "B", .5), achrian=(732585634, "B", .5), sofia=(142866273, "B", .8), stadium=(117595593, "A", 1.5)),
        points=(("castle", 41.14945, 24.88318), ("station", 41.12389, 24.89291))),
    rio=lambda: dict(
        strict=True, stately=("theatre", "government", "place_of_worship"), skip=set(), high=120, low=((0, 0), 0), rugged=True,
        old=[(xy(-22.9385, -43.1935), 420), (xy(-22.9480, -43.1640), 380)], core=(xy(-22.9680, -43.1830), 900), pad=95, sea=(-22.9780, -43.1600), sea2=(-22.9400, -43.1680), canals={2138398}, clear=[],
        hills=[(2440, -735, 170, 112)],  # the top of the Sugarloaf, which the height data rounds off
        open=[(1330, -60, 14), (-215, -1000, 40), (850, -2150, 34), (2300, -1240, 30), (380, 1010, 34), (-2060, 2260, 34), *((465 + math.sin(5.105) * a + math.cos(5.105) * b, 1258 + math.cos(5.105) * a - math.sin(5.105) * b, r) for a in range(-200, 201, 20) for b, r in ((0, 28), (-40, 34)))], views=(), hoods=[("botafogo", "Botafogo", -22.9510, -43.1840), ("copacabana", "Copacabana", -22.9700, -43.1850), ("leme", "Leme", -22.9630, -43.1700), ("urca", "Urca", -22.9480, -43.1640), ("flamengo", "Flamengo", -22.9340, -43.1760), ("laranjeiras", "Laranjeiras", -22.9350, -43.1880), ("cosmevelho", "Cosme Velho", -22.9410, -43.1990), ("humaita", "Humaitá", -22.9555, -43.1980), ("peixoto", "Bairro Peixoto", -22.9640, -43.1880), ("redbeach", "Praia Vermelha", -22.9550, -43.1660), ("ipanema", "Ipanema", -22.9790, -43.1960), ("catete", "Catete", -22.9360, -43.1800)], nobox=(),
        shapes=dict(), points=(("cable1", -22.9555, -43.1670), ("cable2", -22.9510, -43.1650), ("cable3", -22.9494, -43.1565))),
    sanfrancisco=lambda: dict(
        strict=True, stately=("theatre", "government", "place_of_worship"), skip={288371295, 5504536, 24433395, 125109968}, high=150, low=((0, 0), 0), rugged=True,
        old=[(xy(37.7925, -122.4350), 700)], core=(xy(37.7950, -122.4230), 500), pad=95, sea=(37.8150, -122.4500), clear=[],
        links=[dict(name="Golden Gate Bridge", path=[(-2152, -448), (-2235, -628), (-2300, -1330), (-2398, -2385), (-2412, -2500)], wide=13.5, top=67, loose=True)],
        decks=6.5, open=[(421, 61, 12), (2381, -136, 5), (1101, -222, 26), (2060, -202, 26), (2207, 1397, 34), (-1499, 1843, 34), (-1959, -329, 24), (1251, 1397, 20), (-1010, -90, 14), *((-1092 + math.sin(4.451) * a + math.cos(4.451) * b, 10 + math.cos(4.451) * a - math.sin(4.451) * b, r) for a in range(-200, 201, 20) for b, r in ((0, 28), (-40, 34)))], views=(), hoods=[("presidio", "The Presidio", 37.7985, -122.4640), ("marina", "Marina District", 37.8030, -122.4375), ("cowhollow", "Cow Hollow", 37.7975, -122.4365), ("pacheights", "Pacific Heights", 37.7925, -122.4355), ("japantown", "Japantown", 37.7855, -122.4300), ("russianhill", "Russian Hill", 37.8010, -122.4240), ("wharf", "Fisherman's Wharf", 37.8070, -122.4245), ("fortmason", "Fort Mason", 37.8060, -122.4305), ("richmond", "Inner Richmond", 37.7815, -122.4650), ("laurel", "Laurel Heights", 37.7855, -122.4480), ("crissy", "Crissy Field", 37.8040, -122.4640), ("seacliff", "Sea Cliff", 37.7880, -122.4800), ("polk", "Polk Gulch", 37.7900, -122.4220), ("nob", "Nob Hill", 37.7935, -122.4225)], nobox=(),
        shapes=dict(rotunda=(288371295, "B", 1), fort=(5504536, "B", 1)), points=(("palace", 37.8029, -122.4484), ("cable", 37.8060, -122.4235), ("alcatraz", 37.8267, -122.4230))),
    newyork=lambda: dict(
        strict=True, stately=("theatre", "government", "library", "cathedral"), skip={34633854, 42500770, 137989966, 50603780, 16231018, 11171793, 11171765, 812938420, 812681364, 812959162}, high=480, low=((0, 0), 0),
        old=[(xy(40.7340, -74.0030), 620), (xy(40.7290, -73.9860), 600)], core=(xy(40.7560, -73.9800), 900), pad=95, sea=(40.7600, -74.0080), sea2=(40.7450, -73.9650), decks=7, clear=[],
        open=[(1985, 1140, 34), (155, -410, 14), (640, -170, 6), (-255, 880, 34), (640, -1880, 30), (1560, -180, 26), (-470, 1560, 30), (-60, -860, 10), *((912 + math.sin(1.44) * a + math.cos(1.44) * b, -2361 + math.cos(1.44) * a - math.sin(1.44) * b, r) for a in range(-200, 201, 20) for b, r in ((0, 28), (-40, 34)))], views=(), hoods=[("midtown", "Midtown", 40.7545, -73.9820), ("timessq", "Times Square", 40.7580, -73.9855), ("hellskitchen", "Hell's Kitchen", 40.7640, -73.9920), ("chelsea", "Chelsea", 40.7460, -74.0010), ("hudsonyards", "Hudson Yards", 40.7535, -73.9985), ("garment", "Garment District", 40.7535, -73.9905), ("murrayhill", "Murray Hill", 40.7480, -73.9780), ("kipsbay", "Kips Bay", 40.7415, -73.9775), ("flatiron", "Flatiron District", 40.7410, -73.9895), ("gramercy", "Gramercy", 40.7370, -73.9845), ("village", "Greenwich Village", 40.7335, -74.0010), ("eastvillage", "East Village", 40.7290, -73.9870), ("turtlebay", "Turtle Bay", 40.7535, -73.9690), ("uppereast", "Upper East Side", 40.7690, -73.9640), ("lincoln", "Lincoln Square", 40.7710, -73.9850), ("suttonplace", "Sutton Place", 40.7585, -73.9620)], nobox=(),
        shapes=dict(empire=(34633854, "B", 1), chrysler=(42500770, "B", 1), un=(137989966, "B", 1), intrepid=(50603780, "B", 1), vessel=(16231018, "B", 1)), points=(("rock", 40.7587, -73.9787), ("cathedral", 40.7585, -73.9760))),
    london=lambda: dict(
        strict=True, stately=("theatre", "government", "cathedral", "palace", "museum", "university"), skip={204068874, 369161987, 5006061, 364313092, 123557148, 31110737, 4959489, 150920358}, high=320, low=((0, 0), 0),
        old=[(xy(51.5120, -0.1290), 620), (xy(51.5170, -0.1050), 620)], core=(xy(51.5140, -0.0880), 750), pad=95, sea=None, canals={28934, 70347, 276130}, decks=7.5, clear=[],
        open=[(-1298, -239, 9), (-559, 121, 20), (-1189, 561, 24), (-1283, -1642, 10), (-479, -1219, 24), (1513, 693, 14), (-893, -759, 4), (898, -835, 8), (-600, -10, 14), *((-2196 + math.sin(1.702) * a + math.cos(1.702) * b, 269 + math.cos(1.702) * a - math.sin(1.702) * b, r) for a in range(-200, 201, 20) for b, r in ((0, 28), (-40, 34)))], views=(), hoods=[("westminster", "Westminster", 51.4995, -0.1300), ("soho", "Soho", 51.5135, -0.1330), ("covent", "Covent Garden", 51.5120, -0.1230), ("stjames", "St James's", 51.5070, -0.1370), ("mayfair", "Mayfair", 51.5105, -0.1440), ("bloomsbury", "Bloomsbury", 51.5210, -0.1270), ("holborn", "Holborn", 51.5180, -0.1150), ("clerkenwell", "Clerkenwell", 51.5235, -0.1060), ("city", "The City", 51.5135, -0.0890), ("southbank", "South Bank", 51.5055, -0.1150), ("lambeth", "Lambeth", 51.4960, -0.1160), ("borough", "Borough", 51.5010, -0.0930), ("bermondsey", "Bermondsey", 51.4990, -0.0800), ("elephant", "Elephant and Castle", 51.4945, -0.1000), ("pimlico", "Pimlico", 51.4890, -0.1370), ("shoreditch", "Shoreditch", 51.5240, -0.0800)], nobox=(),
        shapes=dict(paul=(369161987, "B", 1), abbey=(364313092, "B", 1), palace=(1567699, "B", 1), belfast=(5006061, "B", 1)), points=(("ben", 51.50073, -0.12463), ("eye", 51.5033, -0.1196), ("shard", 51.5045, -0.0865), ("nelson", 51.5078, -0.1280), ("tower", 51.5081, -0.0759))),
    paris=lambda: dict(
        strict=True, stately=("theatre", "government", "cathedral", "palace", "museum", "university"), skip={5013364, 226413508, 16407465, 112452790, 227762241, 72937686, 201611261, 227483542, 16406633}, high=230, low=((0, 0), 0),
        old=[(xy(48.8550, 2.3400), 900), (xy(48.8620, 2.3520), 500)], core=((0, 0), 1), pad=95, sea=None, canals={2191006}, level=26.5, decks=7, clear=[], links=[dict(name="Pont des Arts", path=[(1226, 331), (1264, 244), (1302, 158)], wide=5.5, top=8.2)],
        open=[(61, -539, 14), (2142, 70, 5), (931, 694, 5), (-1416, 547, 34), (-734, -2206, 26), (1944, -297, 24), (1402, 1532, 20), (-1869, 193, 20), (1681, 521, 8), (-505, -149, 16), *((558 + math.sin(4.189) * a + math.cos(4.189) * b, -255 + math.cos(4.189) * a - math.sin(4.189) * b, r) for a in range(-200, 201, 20) for b, r in ((0, 28), (-40, 34)))], views=(), hoods=[("louvre", "Louvre", 48.8625, 2.337), ("tuileries", "Tuileries", 48.8645, 2.326), ("opera", "Opéra", 48.8715, 2.332), ("concorde", "Concorde", 48.866, 2.3215), ("elysees", "Champs-Élysées", 48.8705, 2.307), ("etoile", "Étoile", 48.8745, 2.296), ("trocadero", "Trocadéro", 48.8625, 2.289), ("eiffel", "Champ de Mars", 48.8565, 2.2985), ("invalides", "Invalides", 48.8575, 2.313), ("stgermain", "Saint-Germain", 48.854, 2.333), ("latin", "Latin Quarter", 48.85, 2.346), ("cite", "Île de la Cité", 48.855, 2.346), ("marais", "Le Marais", 48.8605, 2.352), ("halles", "Les Halles", 48.8625, 2.3455), ("montparnasse", "Montparnasse", 48.843, 2.323), ("pigalle", "Pigalle", 48.881, 2.337), ("monceau", "Monceau", 48.8795, 2.308), ("luxembourg", "Luxembourg", 48.8465, 2.337)], nobox=(),
        shapes=dict(notre=(201611261, "B", 1), dome=(112452790, "B", 1), pantheon=(16407465, "B", 1), garnier=(54667456, "B", 1), louvre=(3262297, "B", 1.5)), points=(("eiffel", 48.8583, 2.2945), ("arc", 48.8738, 2.2950), ("obelisk", 48.8655, 2.3212), ("vendome", 48.8675, 2.3295))),
    capetown=lambda: dict(
        strict=True, stately=("theatre", "government", "library", "museum"), skip={57263, 158441581}, high=140, low=((0, 0), 0),
        old=[(xy(-33.9205, 18.4147), 420)], core=(xy(-33.9215, 18.4240), 700), pad=95, sea=(-33.9060, 18.4330), rugged=True, decks=6.5, clear=[],
        open=[(595, -357, 22), (-326, -736, 5), (-605, -1428, 14), (-128, -45, 34), (947, -1006, 20), (-434, 1001, 30), (1501, 301, 30), (481, -2142, 12), (725, -186, 6), (-331, -728, 4), (1128, 262, 6), (-1293, 525, 6), (301, 889, 6), *((1409 + math.sin(.785) * a + math.cos(.785) * b, -1233 + math.cos(.785) * a - math.sin(.785) * b, r) for a in range(-200, 201, 20) for b, r in ((0, 28), (-40, 34)))], views=(), hoods=[("citybowl", "City Centre", -33.9244, 18.4201), ("bokaap", "Bo-Kaap", -33.9205, 18.4147), ("foreshore", "Foreshore", -33.919, 18.429), ("gardens", "Gardens", -33.9328, 18.412), ("oranjezicht", "Oranjezicht", -33.9425, 18.415), ("tamboerskloof", "Tamboerskloof", -33.9283, 18.4064), ("vredehoek", "Vredehoek", -33.94, 18.4231), ("districtsix", "District Six", -33.9305, 18.433), ("zonnebloem", "Zonnebloem", -33.933, 18.427), ("seapoint", "Sea Point", -33.9165, 18.3935), ("greenpoint", "Green Point", -33.908, 18.407), ("dewaterkant", "De Waterkant", -33.916, 18.417), ("waterfront", "Waterfront", -33.908, 18.4225), ("eastcity", "East City", -33.9285, 18.425)], nobox=(),
        shapes=dict(castle=(57263, "B", 1)), points=(("clock", -33.9065, 18.4222), ("gun", -33.9151, 18.4115), ("hall", -33.9254, 18.4238))),
    nairobi=lambda: dict(
        strict=True, stately=("theatre", "government", "library", "museum"), skip={1577485374, 140320795, 101814681}, high=200, low=((0, 0), 0),
        old=[], core=(xy(-1.2850, 36.8230), 650), level=1632, clear=[],
        open=[(405, -259, 16), (-351, 81, 34), (-586, -532, 30), (-640, -600, 24), (521, -1419, 14), (426, -1285, 24), (-633, 796, 15), (-700, 862, 24), (1551, 180, 16), (1482, 220, 24), (-329, 131, 16), (-450, -1773, 6), (691, 301, 14), (380, -135, 20), (334, -172, 18),
              *((1326 + math.sin(6.021) * a + math.cos(6.021) * b, 45 + math.cos(6.021) * a - math.sin(6.021) * b, r) for a in range(-200, 201, 20) for b, r in ((0, 28), (-40, 34)))], views=(), hoods=[("cbd", "City Centre", -1.285, 36.823), ("milimani", "Milimani", -1.2899, 36.8108), ("upperhill", "Upper Hill", -1.2985, 36.8129), ("ngara", "Ngara", -1.276, 36.829), ("kariokor", "Kariokor", -1.2789, 36.8361), ("gikomba", "Gikomba", -1.2867, 36.8395), ("starehe", "Starehe", -1.2815, 36.839), ("westlands", "Riverside", -1.272, 36.804), ("chiromo", "Chiromo", -1.2738, 36.808), ("kilimani", "Kilimani", -1.293, 36.8), ("southb", "South B", -1.308, 36.834), ("nairobiwest", "Nairobi West", -1.307, 36.8231), ("industrial", "Industrial Area", -1.3, 36.836), ("parkroad", "Park Road", -1.2705, 36.833)], nobox=(),
        shapes=dict(jamia=(140320795, "B", 1)), points=(("kicc", -1.2886, 36.8233), ("family", -1.2872, 36.8207), ("museum", -1.2740, 36.8149))),
    cairo=lambda: dict(
        strict=True, stately=("theatre", "government"), skip={540058405, 4420396, 4420397, 4420398, 25416060, 25416067, 73174154, 97577625, 510732343}, high=200, low=((0, 0), 0),
        old=[], core=(xy(29.9880, 31.1600), 0), clear=[(-1311, 387, 330), (-1711, 765, 300), (-1887, 1149, 250), (-1000, 890, 120), (-1200, 1060, 190), (-1350, 1000, 200), (-1660, 330, 230), (-1130, 160, 130)],
        open=[(-1179, -192, 16), (-819, 801, 7), (-1180, 640, 60), (-1130, 540, 10), (-930, 790, 8), (-1500, 900, 10), (-1760, 1080, 10), (-1380, 1370, 10), (-671, -273, 15), (-299, 611, 15), (-259, 1936, 15), (-998, 856, 48), (-909, 840, 8), (-1980, 1560, 8),
              *((-1668 + math.sin(.916) * a + math.cos(.916) * b, 1760 + math.cos(.916) * a - math.sin(.916) * b, r) for a in range(-200, 201, 20) for b, r in ((0, 28), (-40, 34)))], views=(), hoods=[("mena", "Mena House", 29.986, 31.133), ("samman", "Nazlet El Samman", 29.976, 31.1425), ("batran", "Nazlet El Batran", 29.9674, 31.1497), ("akhdar", "Kom El Akhdar", 29.988, 31.15), ("haram", "Al Haram", 29.993, 31.16), ("mariouteya", "Mariouteya", 29.982, 31.1545), ("kafr", "Kafr Ghati", 29.988, 31.138), ("remaya", "Remaya Square", 29.995, 31.129), ("nasr", "Kafr Nassar", 29.974, 31.153), ("talbiya", "Talbiya", 29.985, 31.168), ("omraniya", "Omraniya", 29.973, 31.168), ("gabal", "Kafr El Gabal", 29.967, 31.141), ("hadaek", "Hadaek Al Ahram", 30.003, 31.1252), ("faisal", "Faisal", 30.0, 31.15)], nobox=("plateau", "hadaba", "khufu", "sphinx"),
        shapes=dict(cinema=(34875404, "B", 1)), points=(("khufu", 29.9792, 31.1342), ("sphinx", 29.9753, 31.1376), ("remaya", 29.9945, 31.1290))),
    harbour=lambda: dict(
        strict=True, stately=(), skip=set(), high=200, low=((0, 0), 0), old=[], core=((0, 0), 0), pad=95, sea=(-0.013514, 0.), clear=[], nobox=(), views=(), shapes=dict(), points=(("quay", -0.001874, 0.),),
        open=[(0, 208, 34), (0, -60, 44), (-1200, 200, 34), (1250, 160, 34), (-380, -900, 34), *((1500 + a, -1700 + b, r) for a in range(-200, 201, 20) for b, r in ((0, 28), (40, 34)))],
        hoods=[("quay", "First Quay", -0.00108, 0.00000), ("nets", "The Nets", -0.00135, -0.00631), ("lamps", "Lamp Hill", -0.00090, 0.00631), ("lowdoors", "Low Doors", 0.00270, -0.00270), ("ferries", "The Ferries", 0.00360, 0.00450), ("shells", "Shell Yard", -0.00450, -0.01261), ("eastpier", "East Pier", -0.00450, 0.01261), ("upper", "Upper Ring", 0.00811, -0.00811), ("silent", "Silent Court", 0.00901, 0.00811), ("terraces", "The Terraces", 0.01171, 0.00000), ("saltworks", "Salt Works", 0.00450, -0.01712), ("farlight", "Far Light", 0.00450, 0.01712)]),
    factory=lambda: dict(
        strict=True, stately=(), skip=set(), high=200, low=((0, 0), 0), old=[], core=((0, 0), 0), clear=[], nobox=(), views=(), shapes=dict(), points=(("yard", 0., 0.),),
        open=[(0, 0, 330), (-945, 910, 50), (945, 910, 40), (-945, -910, 40), (0, -1640, 40), (0, 1455, 50), *((1500 + a, -1700 + b, r) for a in range(-200, 201, 20) for b, r in ((0, 28), (40, 34)))],
        hoods=[("gate", "South Gate", -0.01351, 0.00000), ("press", "Press Halls", -0.00541, -0.00631), ("moulds", "The Moulds", -0.00541, 0.00631), ("furnace", "Furnace Row", 0.00000, -0.01171), ("cooling", "Cooling Fields", 0.00000, 0.01171), ("rims", "Rim Shops", 0.00631, -0.00631), ("lenses", "Lens Shops", 0.00631, 0.00631), ("sleep", "Sleeping Halls", -0.01261, -0.01532), ("ration", "Ration Yard", -0.01261, 0.01532), ("scrap", "Scrap Field", 0.01351, -0.01532), ("tests", "Test Stands", 0.01712, 0.00000), ("counting", "Counting House", 0.00721, 0.01712)]),
    capital=lambda: dict(
        strict=True, stately=(), skip=set(), high=200, low=((0, 0), 0), old=[], core=((0, 0), 0), clear=[], nobox=(), views=(), shapes=dict(), points=(("seat", 0., 0.),),
        open=[(0, 0, 250), (0, 1040, 44), (-1090, 640, 34), (1100, -620, 34), (-200, -1690, 34), (0, 1960, 34), *((1500 + a, -1700 + b, r) for a in range(-200, 201, 20) for b, r in ((0, 28), (40, 34)))],
        hoods=[("judges", "Judges' Ring", -0.00315, 0.00315), ("scribes", "Scribes' Ring", -0.00225, -0.00450), ("answers", "Hall of Answers", 0.00586, 0.00000), ("uniforms", "Uniform Quarter", -0.00270, 0.00811), ("waiting", "The Waiting Rooms", -0.01081, 0.00000), ("west", "West Queue", 0.00000, -0.01081), ("east", "East Queue", 0.00270, 0.01261), ("archive", "The Archive", 0.00811, -0.00721), ("barracks", "Barracks", 0.00991, 0.00811), ("gardens", "Glass Gardens", -0.01171, -0.01081), ("outer", "Outer Ring", -0.01351, 0.01171), ("northgate", "North Gate", 0.01892, 0.00000)]),
    antarctica=lambda: dict(
        strict=True, stately=(), skip={329708565, 1389209825, 329705242}, old=[], core=((0, 0), 1), low=((0, 0), 0), high=14, pad=95, sea=(-77.8640, 166.6300), frozen=True, clear=[],
        hills=[(484, 815, 330, 118), (1250, -860, 620, 120), (-420, -1950, 560, 62), (520, -2250, 520, 84)],  # Observation Hill, Crater Hill, Arrival Heights and Second Crater: the public height data has worn them flat
        open=[], views=(), hoods=[("mainstreet", "Main Street", -77.8475, 166.6690), ("hutpoint", "Hut Point", -77.8455, 166.6440), ("icepier", "Ice Pier", -77.8500, 166.6560), ("fuel", "Fuel Tanks", -77.8495, 166.6860), ("arrival", "Arrival Heights", -77.8320, 166.6560), ("gap", "The Gap", -77.8515, 166.7050), ("scott", "Scott Base", -77.8490, 166.7640)], nobox=(),
        shapes=dict(), points=(("chapel", -77.8472, 166.6617), ("hut", -77.8458, 166.6414))),
    sydney=lambda: dict(
        strict=True, stately=("theatre", "government"), skip={9596872, 382401361, 156584774}, high=280, low=((0, 0), 0),
        old=[(xy(-33.8595, 151.2080), 330)], core=(xy(-33.8670, 151.2085), 650), pad=95, sea=(-33.8560, 151.2200), coast=15522136, clear=[], decks=6.5,
        open=[(-12, 90, 12), (-70, 1257, 60), (-189, -759, 26), (-1764, 1730, 30), (1600, 1400, 34), (-215, -1891, 26), *((707 + math.sin(5.629) * a + math.cos(5.629) * b, 255 + math.cos(5.629) * a - math.sin(5.629) * b, r) for a in range(-200, 201, 20) for b, r in ((0, 28), (-40, 34)))], links=[dict(name="Sydney Harbour Bridge", path=[(-446, -349), (-396, -545), (-254, -824), (13, -1331), (53, -1560), (87, -1622)], wide=12, top=38)],
        views=(), hoods=[("rocks", "The Rocks", -33.86, 151.2085), ("millers", "Millers Point", -33.8592, 151.2045), ("quay", "Circular Quay", -33.8615, 151.211), ("wynyard", "Wynyard", -33.8657, 151.206), ("martin", "Martin Place", -33.8677, 151.2095), ("macquarie", "Macquarie Street", -33.864, 151.2125), ("townhall", "Town Hall", -33.8735, 151.206), ("chinatown", "Chinatown", -33.8785, 151.2045), ("haymarket", "Haymarket", -33.881, 151.203), ("ultimo", "Ultimo", -33.879, 151.198), ("pyrmont", "Pyrmont", -33.8695, 151.1945), ("barangaroo", "Barangaroo", -33.864, 151.202), ("woolloo", "Woolloomooloo", -33.8705, 151.2195), ("darlinghurst", "Darlinghurst", -33.8785, 151.219), ("surry", "Surry Hills", -33.8835, 151.211), ("potts", "Potts Point", -33.869, 151.2255), ("kings", "Kings Cross", -33.8745, 151.224), ("elizabeth", "Elizabeth Bay", -33.8715, 151.2275), ("kirribilli", "Kirribilli", -33.848, 151.215), ("milsons", "Milsons Point", -33.846, 151.2115), ("mcmahons", "McMahons Point", -33.845, 151.204), ("neutral", "Neutral Bay", -33.839, 151.219)], nobox=(),
        shapes=dict(opera=(9596872, "B", 1), qvb=(40717424, "B", 1), cathedral=(16749128, "B", 1), townhall=(104948253, "B", 1)),
        points=(("tower", -33.8704, 151.2089), ("fort", -33.8549, 151.2256))),
    tokyo=lambda: dict(
        strict=True, stately=("theatre", "government", "shrine", "temple"), skip={4247312, 10071391, 101925760, 3361370, 153924771, 55895868}, high=360, low=((0, 0), 0),
        old=[], core=(xy(35.6600, 139.7010), 700), pad=95, clear=[(-177, -196, 60)],
        towers=True,  # the satellites measured roofs here, too
        open=[(-2060, 556, 26), (-177, -196, 60), (1992, 613, 60), *((-2364 + math.sin(3.011) * a + math.cos(3.011) * b, -646 + math.cos(3.011) * a - math.sin(3.011) * b, r) for a in range(-200, 201, 20) for b, r in ((0, 28), (-40, 34)))],
        views=(), hoods=[("shibuya", "Shibuya", 35.659, 139.7035), ("harajuku", "Harajuku", 35.67, 139.706), ("omotesando", "Omotesando", 35.665, 139.711), ("aoyama", "Aoyama", 35.67, 139.719), ("roppongi", "Roppongi", 35.663, 139.7315), ("azabu", "Azabu", 35.6555, 139.7345), ("hiroo", "Hiroo", 35.6515, 139.7215), ("ebisu", "Ebisu", 35.6475, 139.711), ("daikanyama", "Daikanyama", 35.6495, 139.703), ("akasaka", "Akasaka", 35.6735, 139.7365), ("nagatacho", "Nagatacho", 35.6765, 139.743), ("toranomon", "Toranomon", 35.668, 139.7465), ("shiba", "Shiba", 35.655, 139.7475), ("mita", "Mita", 35.647, 139.742), ("shirokane", "Shirokane", 35.644, 139.731), ("sendagaya", "Sendagaya", 35.68, 139.711), ("yotsuya", "Yotsuya", 35.6845, 139.728), ("shinanomachi", "Shinanomachi", 35.6805, 139.72)], nobox=(),
        shapes=dict(gym=(101925760, "B", 1), diet=(3361370, "B", 1), stadium=(10071391, "B", 2), mori=(153924771, "B", 1)),
        points=(("dog", 35.6590, 139.7006), ("torii", 35.6741, 139.7013), ("temple", 35.6574, 139.7483))),
    shanghai=lambda: dict(
        strict=True, stately=("theatre", "government"), skip={165792123, 10691100, 376075961, 40778038}, high=400, low=((0, 0), 0),
        old=[(xy(31.2275, 121.4875), 420), (xy(31.2195, 121.4840), 500)], core=(xy(31.2365, 121.4800), 700), pad=95, sea=None, canals={8002009, 71118319, 71118583, 511382730, 16334990, 19604220}, clear=[],
        surface={479205309, 479210212, 484295014, 484295019, 484295020, 9704035, 1066735068},  # the river tunnels: they weigh nothing now, and float
        open=[(-839, 1, 34), (670, -329, 50), (-968, -307, 10), (-942, -316, 11), (-918, -324, 13), (-895, -332, 15), (-855, -345, 26), (-157, -578, 34)],
        views=(), hoods=[("bund", "The Bund", 31.2375, 121.486), ("lujiazui", "Lujiazui", 31.2395, 121.5005), ("century", "Century Avenue", 31.2345, 121.5065), ("nanjing", "Nanjing Road", 31.2365, 121.4775), ("peoples", "People's Square", 31.2312, 121.4712), ("yuyuan", "Yuyuan Garden", 31.2275, 121.4875), ("laoximen", "Laoximen", 31.2195, 121.4815), ("xintiandi", "Xintiandi", 31.2215, 121.4715), ("dongjiadu", "Dongjiadu", 31.2175, 121.496), ("suhe", "Suzhou Creek", 31.2445, 121.4775), ("qipu", "Qipu Road", 31.2475, 121.4745), ("hongkou", "Hongkou", 31.253, 121.485), ("beiwaitan", "North Bund", 31.252, 121.496), ("tilanqiao", "Tilanqiao", 31.255, 121.506), ("yangjiadu", "Yangjiadu", 31.2262, 121.5075), ("weifang", "Weifang", 31.2262, 121.5165), ("tangqiao", "Tangqiao", 31.218, 121.5155), ("yuanshen", "Yuanshen", 31.235, 121.5185)], nobox=(),
        shapes=dict(pearl=(40778038, "B", 1), tower=(165792123, "B", 1), opener=(10691100, "B", 1), pagoda=(376075961, "B", 1), peace=(2376366, "B", 1)),
        points=(("customs", 31.2374, 121.4853), ("bull", 31.2359, 121.4866))),
    mumbai=lambda: dict(
        strict=True, stately=("university", "theatre"), skip={18045768, 28846517, 28845634, 7432173, 50880513},
        old=[(xy(18.9340, 72.8340), 520), (xy(18.9520, 72.8310), 700)], core=(xy(18.9340, 72.8340), 500), pad=95, sea=(18.9300, 72.8150), sea2=(18.9300, 72.8500), canals=set(), clear=[],
        open=[(571, 1946, 34), (600, 40, 40), (-4, 1000, 34), (73, 527, 45), (983, -2189, 34), (-519, 1421, 34), (-722, -1036, 34)],
        dry=[(571, 1946, 34), (600, 35, 42), (-99, -899, 24), (-1179, -1596, 26), (983, -2189, 40), (-519, 1421, 40), (-722, -1036, 40), (73, 527, 60)] + [(1388, 92 + d, 26) for d in range(-215, 216, 20)],  # above the highest tide
        views=(), hoods=[("churchgate", "Churchgate", 18.9322, 72.8264), ("marinedrive", "Marine Drive", 18.942, 72.8237), ("girgaon", "Girgaon", 18.9543, 72.818), ("kalbadevi", "Kalbadevi", 18.9492, 72.8279), ("bhuleshwar", "Bhuleshwar", 18.9537, 72.8275), ("fort", "Fort", 18.9335, 72.8345), ("bora", "Bora Bazaar", 18.9364, 72.8356), ("ballard", "Ballard Estate", 18.9367, 72.8391), ("kalaghoda", "Kala Ghoda", 18.9285, 72.8326), ("apollo", "Apollo Bandar", 18.9229, 72.8337), ("nariman", "Nariman Point", 18.9271, 72.8236), ("masjid", "Masjid Bunder", 18.952, 72.8396), ("dongri", "Dongri", 18.96, 72.8365), ("pydhonie", "Pydhonie", 18.954, 72.8324), ("malabar", "Malabar Hill", 18.956, 72.806), ("dhobi", "Dhobi Talao", 18.944, 72.829), ("mandvi", "Mandvi", 18.957, 72.8356), ("gamdevi", "Gamdevi", 18.9585, 72.8122)], nobox=(),
        shapes=dict(terminus=(18045768, "B", 1), palace=(28846517, "B", 1), gateway=(28845634, "B", .5), stadium=(402022935, "A", 1), hall=(50880513, "B", .8), exchange=(28847038, "B", 1)),
        points=(("clock", 18.92982, 72.83005), ("fountain", 18.93255, 72.83160))),
    dubai=lambda: dict(
        strict=True, stately=("theatre",), skip={446646206, 393391115, 393391114, 386649647, 217936504}, high=400, low=((0, 0), 0),
        old=[], core=(xy(25.2150, 55.2800), 0), pad=95, sea=(25.2330, 55.2560), canals={532459082}, clear=[],
        open=[(-628, -1000, 34), (-118, 776, 34), (610, -950, 36), (-1434, 1130, 40), (-2250, -1040, 40), (-549, 2028, 40), (300, -560, 30), (560, 300, 50)],
        views=(), hoods=[("downtown", "Downtown", 25.1965, 55.2735), ("difc", "Finance Gate", 25.2125, 55.2815), ("tradecentre", "Trade Centre", 25.2190, 55.2805), ("tradecentre2", "Exhibition Halls", 25.2200, 55.2865), ("satwa", "Satwa", 25.2210, 55.2735), ("badaa", "Al Badaa", 25.2245, 55.2685), ("citywalk", "City Walk", 25.2075, 55.2625), ("alwasl", "Al Wasl", 25.2010, 55.2580), ("jumeirah", "Jumeirah", 25.2250, 55.2590), ("jaffiliya", "Al Jaffiliya", 25.2355, 55.2880), ("kifaf", "Al Kifaf", 25.2310, 55.2970), ("zabeel", "Zabeel", 25.2110, 55.2965), ("zabeel2", "Zabeel Heights", 25.2040, 55.2960), ("zayedroad", "Great Road", 25.2070, 55.2745)], nobox=(),
        shapes=dict(needle=(446646206, "B", 1), twin1=(393391115, "B", .5), twin2=(393391114, "B", .5)),
        points=(("mosque", 25.2338, 55.2655), ("museum", 25.2192, 55.2820), ("frame", 25.2355, 55.3003), ("crane", 25.2080, 55.2788))),
    tbilisi=lambda: dict(
        strict=True, stately=("theatre", "university"), skip={1207148734, 1207148735, 585352693, 1064270003, 1062718406, 1206434174, 1207561125, 1018836829, 198140507, 503328572, 19630608, 77895547, 1063062536},
        old=[(xy(41.6905, 44.8085), 420), (xy(41.6900, 44.8010), 380), (xy(41.6965, 44.8065), 300)], core=(xy(41.7000, 44.7960), 500), river={81145117, 12739554}, spans=60, bank=.62, flows=True, clear=[],
        open=[(124, 84, 40), (-348, -704, 26), (-316, -1652, 34), (1290, -190, 40), (204, -648, 30), (868, 36, 60), (850, 90, 50), (1373, -284, 60), (541, -90, 14), (920, 780, 40)],
        views=(), hoods=[("freedom", "Freedom Square", 41.6934, 44.8015), ("rustaveli", "Rustaveli", 41.7016, 44.7953), ("sololaki", "Sololaki", 41.6905, 44.7990), ("kala", "Kala", 41.6920, 44.8070), ("abanotubani", "Abanotubani", 41.6882, 44.8108), ("avlabari", "Avlabari", 41.6925, 44.8145), ("elia", "Elia", 41.6985, 44.8125), ("vera", "Vera", 41.7065, 44.7870), ("marjanishvili", "Marjanishvili", 41.7095, 44.7975), ("chugureti", "Chugureti", 41.7055, 44.8045), ("mtatsminda", "Mtatsminda", 41.6975, 44.7920), ("arsenal", "Arsenal Hill", 41.7070, 44.8200), ("svaneti", "Svaneti Quarter", 41.6995, 44.8260), ("isani", "Isani", 41.6870, 44.8240), ("ortachala", "Ortachala", 41.6795, 44.8230)], nobox=("elia",),
        shapes=dict(sameba=(585352693, "B", 1), metekhi=(1064270003, "B", .5), clock=(1062718406, "B", .3), peace=(1207561125, "B", 1), sioni=(77895547, "B", .8), opera=(59151604, "B", 1), parliament=(1020718, "B", 1), baths=(19630608, "B", .8), narikala=(9820020, "A", 1)),
        points=(("mother", 41.68811, 44.80459), ("tower", 41.6958, 44.7857), ("upper", 41.69573, 44.78642), ("lower", 41.70290, 44.79055), ("monument", 41.69339, 44.80149))),
    moscow=lambda: dict(
        strict=True, stately=(), skip={1359372, 1359374, 1360627, 1360630, 1360631, 1360642, 1360645, 1360651, 1360653, 1360654, 1360655, 1360656, 1360660, 1360661, 1360663, 3229147, 3229300, 3229567, 3061015, 3030568, 7314898, 3272726, 1359281, 1359278, 3028585, 1359243, 1359251, 6210569, 6210568, 136389429, 191679568},
        old=[], core=(xy(55.7560, 37.6200), 700), river={222973, 1451187, 1451181, 1451184}, spans=60, clear=[],
        open=[(504, 44, 45), (112, -312, 60), (-10, -440, 60), (60, -370, 50), (372, -1016, 34), (-1356, -2328, 34), (1200, 2200, 34), (-180, -800, 30), (-250, 520, 50), (-300, 545, 40), (190, -190, 40), (1567, -1391, 40)],
        views=(), hoods=[("zaryadye", "Zaryadye", 55.751, 37.6285), ("kitaygorod", "Kitay-gorod", 55.7555, 37.63), ("okhotny", "Okhotny Ryad", 55.7575, 37.6165), ("lubyanka", "Lubyanka", 55.76, 37.6265), ("kuznetsky", "Kuznetsky Most", 55.7618, 37.6215), ("trubnaya", "Trubnaya", 55.7677, 37.6215), ("chistye", "Chistye Prudy", 55.763, 37.642), ("taganka", "Taganka", 55.7415, 37.652), ("kotelniki", "Kotelniki", 55.7463, 37.644), ("balchug", "Balchug", 55.7455, 37.6275), ("bolotnaya", "Bolotnaya", 55.7455, 37.6165), ("zamoskvorechye", "Zamoskvorechye", 55.7395, 37.6275), ("polyanka", "Polyanka", 55.7365, 37.6185), ("paveletskaya", "Paveletskaya", 55.731, 37.638), ("yakimanka", "Yakimanka", 55.7345, 37.61), ("gorky", "Gorky Park", 55.7315, 37.6035), ("prechistenka", "Prechistenka", 55.7435, 37.597), ("arbat", "Arbat", 55.75, 37.5925), ("newarbat", "New Arbat", 55.7525, 37.592), ("nikitskaya", "Nikitskaya", 55.7575, 37.599), ("pushkinskaya", "Pushkinskaya", 55.7655, 37.6055), ("triumfalnaya", "Triumfalnaya", 55.7698, 37.5965)], nobox=("okhotny", "bolotnaya", "newarbat", "kitaygorod"),
        shapes=dict(basil=(3030568, "B", 1), gum=(3330565, "B", 1), history=(5963922, "B", 1), saviour=(7314898, "B", 1), bolshoi=(3334755, "B", 1), kotelniki=(136389429, "B", 1)),
        points=()),
    istanbul=lambda: dict(
        strict=True, stately=(), skip={109862851, 18055570, 1564032, 7574356, 23236783, 175518494, 12342892, 18161438, 865322627, 23276526, 103821245, 398210642, 398303919, 398303494, 398210643, 398219280, 639302102, 1153684927, 121473777, 121473778, 642004951, 642004947, 642004197, 642004949, 1184538075},
        old=[(xy(41.0110, 28.9700), 900), (xy(41.0160, 28.9590), 600), (xy(41.0260, 28.9740), 420), (xy(41.0290, 28.9510), 500), (xy(41.0050, 28.9770), 500)], core=(xy(41.0372, 28.9860), 420), pad=95, sea=(41.0200, 28.9950), clear=[],
        open=[(-190, 1470, 60), (90, 1300, 60), (-500, 160, 40), (600, -2010, 45), (-250, -690, 20), (-1000, 1060, 40), (-60, 330, 24), (1520, -2010, 30), *((-2310 + math.sin(1.95) * a - math.cos(1.95) * b, 2160 + math.cos(1.95) * a + math.sin(1.95) * b, r) for a in range(-200, 201, 20) for b, r in ((0, 26), (32, 34)) if b == 0 or a < 0)],  # the last ones: the airfield
        views=(), hoods=[("sultanahmet", "Sultanahmet", 41.00620, 28.97620), ("eminonu", "Eminönü", 41.01700, 28.97220), ("sirkeci", "Sirkeci", 41.01420, 28.97620), ("grandbazaar", "Grand Bazaar", 41.01060, 28.96810), ("beyazit", "Beyazıt", 41.01030, 28.96400), ("suleymaniye", "Süleymaniye", 41.01630, 28.96200), ("cagaloglu", "Cağaloğlu", 41.01000, 28.97550), ("kumkapi", "Kumkapı", 41.00500, 28.96460), ("yenikapi", "Yenikapı", 41.00550, 28.95250), ("vefa", "Vefa", 41.01600, 28.95800), ("cibali", "Cibali", 41.02360, 28.95900), ("fener", "Fener", 41.02900, 28.95100), ("galata", "Galata", 41.02560, 28.97350), ("karakoy", "Karaköy", 41.02360, 28.97750), ("tophane", "Tophane", 41.02720, 28.98080), ("cihangir", "Cihangir", 41.03250, 28.98400), ("istiklal", "İstiklal", 41.03300, 28.97780), ("taksim", "Taksim", 41.03680, 28.98500), ("kasimpasa", "Kasımpaşa", 41.03500, 28.96550), ("dolapdere", "Dolapdere", 41.03840, 28.97600), ("besiktas", "Beşiktaş", 41.04200, 29.00200), ("kabatas", "Kabataş", 41.03450, 28.99150)], nobox=("vefa", "karakoy", "cagaloglu", "cihangir"),
        shapes=dict(ayasofya=(109862851, "B", .8), sultanahmet=(18055570, "B", .8), suleymaniye=(1564032, "B", .8), yeni=(7574356, "B", .8), rustem=(175518494, "B", .8), beyazit=(12342892, "B", .8), nuruosmaniye=(18161438, "B", .8), taksim=(865322627, "B", .8), galata=(23236783, "B", .5), aqueduct=(23276526, "A", .5), maiden=(398219280, "B", .3)),
        points=(("station", 41.01520, 28.97700), ("square", 41.00650, 28.97560), ("republic", 41.03700, 28.98512), ("obelisk", 41.00593, 28.97540), ("walled", 41.00541, 28.97484), ("fire", 41.01281, 28.96490)))
)[NAME]()

def rings(e):
    """Outer rings of a way or multipolygon, joined end to end."""
    if e["type"] == "way": return [geo(e)]
    parts = [geo(m) for m in e.get("members", []) if m["type"] == "way" and m.get("role") != "inner" and m.get("geometry")]; out = []
    while parts:
        r = parts.pop()
        while r[0] != r[-1]:
            for i, q in enumerate(parts):
                if q[0] == r[-1]: r += q[1:]; break
                if q[-1] == r[-1]: r += q[::-1][1:]; break
            else: break
            parts.pop(i)
        if len(r) > 3: out.append(r)
    return out
def area(p): return sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(p, p[1:] + p[:1])) / 2
def simplify(p, tol):
    if len(p) < 3: return p
    (ax, az), (bx, bz) = p[0], p[-1]; L = math.hypot(bx - ax, bz - az); best, at = 0, 0
    for i in range(1, len(p) - 1):
        d = abs((p[i][0] - ax) * (bz - az) - (p[i][1] - az) * (bx - ax)) / L if L > .01 else math.hypot(p[i][0] - ax, p[i][1] - az)
        if d > best: best, at = d, i
    return simplify(p[:at + 1], tol)[:-1] + simplify(p[at:], tol) if best > tol else [p[0], p[-1]]
def ring(p, tol=.4):
    p = p[:-1] if p[0] == p[-1] else p; k = max(range(len(p)), key=lambda i: math.hypot(p[i][0] - p[0][0], p[i][1] - p[0][1])); q = simplify(p[:k + 1], tol)[:-1] + simplify(p[k:] + p[:1], tol)[:-1]
    out = [a for a, b in zip(q, q[-1:] + q[:-1]) if math.hypot(a[0] - b[0], a[1] - b[1]) > .35]
    for i in range(len(out) - 1, -1, -1):  # corners that are not corners
        a, b, c = out[i - 1], out[i], out[(i + 1) % len(out)]; u, v = (b[0] - a[0], b[1] - a[1]), (c[0] - b[0], c[1] - b[1])
        if len(out) > 3 and abs(u[0] * v[1] - u[1] * v[0]) < .05 * math.hypot(*u) * math.hypot(*v) and u[0] * v[0] + u[1] * v[1] > 0: out.pop(i)
    return out if area(out) > 0 else out[::-1]

# ---------- names of the streets ----------
HALFW = dict(trunk=6, primary=5.6, secondary=5, tertiary=4.2, residential=3.2, unclassified=3.2, living_street=2.8, trunk_link=3.6, primary_link=3.6, secondary_link=3.4, tertiary_link=3.2, pedestrian=3)
if NAME == "antarctica": HALFW.update(service=3, track=3.2)  # all there is: the lanes between the huts and the flagged routes over the ice
def latin(s):
    """Greek in Latin letters, after ELOT 743."""
    plain = str.maketrans("άέήίόύώϊϋΐΰΆΈΉΊΌΎΏΪΫ", "αεηιουωιυιυΑΕΗΙΟΥΩΙΥ"); split = {"άι": "a|i", "άυ": "a|y", "έι": "e|i", "όι": "o|i", "αϊ": "a|i", "οϊ": "o|i", "εϊ": "e|i", "αΐ": "a|i", "οΐ": "o|i", "εΐ": "e|i", "αϋ": "a|y", "οϋ": "o|y"}  # two vowels that are said apart
    two = {"ου": "ou", "αι": "ai", "ει": "ei", "οι": "oi", "γγ": "ng", "γξ": "nx", "γχ": "nch"}; one = dict(zip("αβγδεζηθικλμνξοπρσςτυφχψω", "a v g d e z i th i k l m n x o p r s s t y f ch ps o".split())); out, i, low = "", 0, s.lower()
    while i < len(s):
        pair = low[i:i + 2]; c = low[i].translate(plain); q = pair.translate(plain); n = 2
        if pair in split: r = split[pair].replace("|", "")
        elif q in ("αυ", "ευ", "ηυ") and pair[1:] != "ϋ": nxt = low[i + 2:i + 3].translate(plain); r = one[q[0]] + ("v" if nxt and nxt in "αβγδεζηιλμνορυω" else "f")
        elif q in two and pair[1:] not in ("ϊ", "ϋ", "ΐ", "ΰ"): r = two[q]
        elif q == "μπ" and (i == 0 or not s[i - 1].isalpha()): r = "b"
        else: r, n = one.get(c, s[i]), 1
        if s[i].isupper(): r = r.upper() if len(s) > i + 1 and s[i + 1].isupper() and len(r) > 1 else r[:1].upper() + r[1:]
        out += r; i += n
    return out
def cyrillic(s):
    """Russian in Latin letters, the way the signs of the Moscow metro write it."""
    one = dict(zip("абвгдежзийклмнопрстуфхцчшщъыьэюя", "a b v g d e zh z i y k l m n o p r s t u f kh ts ch sh shch _ y _ e yu ya".split())); out = ""
    for i, c in enumerate(s):
        l = c.lower().replace("ё", "е"); r = one.get(l, c).replace("_", ""); r = "ye" if l == "е" and (i == 0 or s[i - 1].lower() in "аеёиоуыэюяъь ") else r
        out += r[:1].upper() + r[1:] if c.isupper() else r
    return re.sub(r"(?<=[a-z])[iy]y\b", "y", out)
def streets():
    ids, lines = {}, defaultdict(list)
    for w in R:
        t = w["tags"]; name = " ".join(t.get("name", "").split()); name = cyrillic(name) if NAME == "moscow" else " ".join((t.get("name:en") or (name if name.isascii() or NAME in ("rio", "paris") else "")).split()) if NAME in ("harbour", "factory", "capital", "mumbai", "sydney", "rio", "sanfrancisco", "newyork", "london", "paris", "capetown", "nairobi", "antarctica") else " ".join(t.get("name:en", "").split()) if NAME not in OLDER else name
        if not name or t["highway"] not in HALFW or t.get("tunnel") == "yes": continue
        cur = []
        for p in geo(w) + [(1e9, 1e9)]:
            if inside(p, 12): cur.append(p); continue
            if len(cur) > 1: lines[name].append([HALFW[t["highway"]], cur])
            cur = []
    out = []
    for name, parts in lines.items():
        while True:  # join the pieces of a street end to end
            hit = next(((i, j, a, b) for i, (_, p) in enumerate(parts) for j, (_, q) in enumerate(parts) if i != j for a, b in ((p, q), (p[::-1], q), (p, q[::-1])) if a[-1] == b[0]), None)
            if not hit: break
            i, j, a, b = hit; parts = [p for k, p in enumerate(parts) if k not in (i, j)] + [[max(parts[i][0], parts[j][0]), a + b[1:]]]
        for half, p in parts: out.append((half, name, simplify(p, 1)))
    out.sort(key=lambda s: (-s[0], s[1]))
    for _, name, _ in out: ids.setdefault(name, len(ids))
    data = json.dumps(dict(names=[[n, re.sub(r"\bV(?=['΄])", "B", latin(n)).replace("΄", "'")] for n in ids], lines=[[ids[n], round(h * 10), *(round(v) for q in p for v in q)] for h, n, p in out]), ensure_ascii=False, separators=(",", ":")).encode(); z = gzip.compress(data, 9, mtime=0); open(f"{ROOT}/public/maps/{NAME}.streets", "wb").write(z); print("street names", len(ids), "lines", len(out), len(data) // 1024, "KB,", len(z) // 1024, "KB packed")
streets()
if "streets" in ONLY: sys.exit()

# ---------- heights ----------
def mosaic(folder, z):
    t = {tuple(map(int, os.path.basename(f)[:-4].split("_"))): f for f in glob.glob(f"{SRC}/{folder}/*.png")}; x0, y0 = min(k[0] for k in t), min(k[1] for k in t); img = np.zeros(((max(k[1] for k in t) - y0 + 1) * 256, (max(k[0] for k in t) - x0 + 1) * 256))
    for (x, y), f in t.items(): c = np.asarray(Image.open(f).convert("RGB")).astype(float); img[(y - y0) * 256:(y - y0 + 1) * 256, (x - x0) * 256:(x - x0 + 1) * 256] = c[..., 0] * 256 + c[..., 1] + c[..., 2] / 256 - 32768
    n = 2 ** z
    def at(x, zz):
        lo, la = LON + x / MLON, LAT - zz / MLAT; return ((1 - np.log(np.tan(np.radians(la)) + 1 / np.cos(np.radians(la))) / np.pi) / 2 * n - y0) * 256 - .5, ((lo + 180) / 360 * n - x0) * 256 - .5
    return img, at
dem, at = mosaic("dem", 14); dem = ndi.gaussian_filter(ndi.percentile_filter(dem, 15, 11) if "sea" in CITY or "river" in CITY or "towers" in CITY else ndi.median_filter(dem, 5), 3.2)  # roofs and noise out, hills in
HN = 769; g = np.linspace(-HALF, HALF, HN); X, Z = np.meshgrid(g, g); H = ndi.map_coordinates(dem, at(X, Z), order=3, mode="nearest"); print("height", H.min().round(), H.max().round())
far, fat = mosaic("far", 10); FN, FS = 192, 57600; f = np.linspace(-FS / 2, FS / 2, FN); FX, FZ = np.meshgrid(f, f); F = ndi.map_coordinates(ndi.gaussian_filter(far, .8), fat(FX, FZ), order=1, mode="nearest")

for a, c, r, h in CITY.get("hills", ()): d = np.hypot(X - a, Z - c) / r; H = H + h * np.exp(-d ** 2 * 1.9) * (1 + .05 * np.sin(X / 41) * np.cos(Z / 37))
if "level" in CITY: H = H - CITY["level"]; F = np.maximum(F - CITY["level"], 4)  # a river far above the sea, drawn like a sea
if "river" in CITY:  # the surface of the river, or its ice, is the zero of all heights
    im = Image.new("L", (SIZE, SIZE), 0); d = ImageDraw.Draw(im)
    for e in load("water"):
        if e["id"] not in CITY["river"]: continue
        if e["type"] == "way": d.polygon([(x + HALF, z + HALF) for x, z in geo(e)], fill=1); continue
        parts = [m for m in e["members"] if m.get("geometry")]
        for role, v in (("outer", 1), ("inner", 0)):
            for r in rings(dict(type="multipolygon", members=[dict(m, role="outer") for m in parts if (m["role"] == "inner") == (role == "inner")])): d.polygon([(x + HALF, z + HALF) for x, z in r], fill=v)
    WET = np.asarray(im) > 0; deep = ndi.distance_transform_edt(WET); at_grid = lambda a, n: ndi.map_coordinates(a, np.meshgrid(*[np.linspace(0, SIZE, n) - .5] * 2, indexing="ij"), order=1, mode="nearest")
    LEVEL = float(np.median(H[at_grid(deep, HN) > 20])); H = H - LEVEL; F = np.maximum(F - LEVEL, 4); off = at_grid(ndi.distance_transform_edt(~WET), HN); H = np.minimum(np.maximum(H, 2.6), 3 + CITY.get("bank", .16) * np.maximum(0, off - 14)); H = ndi.gaussian_filter(H, 1.2); print("river", round(float(WET.mean()), 3), "level", round(LEVEL, 1), "above it", H.min().round(1), H.max().round(1))

# ---------- buildings ----------
PRINTS = f"{SRC}/osm/footprints.csv.gz"
if os.path.exists(PRINTS):  # outlines traced from satellite images, wherever nobody has drawn the house in OpenStreetMap yet
    im = Image.new("L", (5120, 5120), 0); d = ImageDraw.Draw(im); known = len(B)
    for e in B:
        for r in rings(e): d.polygon([(x + HALF, z + HALF) for x, z in r], fill=1)
    drawn = np.asarray(im)
    for i, l in enumerate(gzip.open(PRINTS, "rt")):
        g = [dict(lat=q[1], lon=q[0]) for q in json.loads(l)["geometry"]["coordinates"][0]]; p = [xy(q["lat"], q["lon"]) for q in g]
        if not all(inside(q) for q in p): continue
        x0, x1, z0, z1 = (int(f(q[k] for q in p) + HALF) for k in (0, 1) for f in (min, max)); one = Image.new("L", (x1 - x0 + 2, z1 - z0 + 2), 0); ImageDraw.Draw(one).polygon([(x + HALF - x0, z + HALF - z0) for x, z in p], fill=1); one = np.asarray(one); spot = drawn[z0:z0 + one.shape[0], x0:x0 + one.shape[1]]
        if (spot & one[:spot.shape[0], :spot.shape[1]]).sum() < .12 * one.sum(): B.append(dict(type="way", id=-i - 1, tags=dict(building="yes"), geometry=g))
    print("traced from satellite images", len(B) - known, "besides", known)
blds = []; CORE, CORE_R = CITY["core"]; fort = lambda t: t.get("tower:type") == "defensive"
for e in B + [e for e in A if fort(e.get("tags", {})) and "building" not in e["tags"] and e["type"] != "node"]:
    t = e["tags"]
    if e["id"] in CITY["skip"] or t.get("building") in ("roof", "ruins", "construction") or t.get("location") == "underground" or t.get("layer", "0").startswith("-"): continue
    for r in rings(e):
        p = ring(r)
        if len(p) < 3 or len(p) > 120 or not all(inside(q) for q in p): continue
        a = abs(area(p)); c = (sum(q[0] for q in p) / len(p), sum(q[1] for q in p) / len(p))
        if a < 14: continue
        old = any(math.hypot(c[0] - q[0], c[1] - q[1]) < rr for q, rr in CITY["old"]); core = math.hypot(c[0] - CORE[0], c[1] - CORE[1]) < CORE_R; kind, u = 0, rnd.random()
        try: lv = float(t.get("building:levels", 0))
        except ValueError: lv = 0
        try: h = float(t.get("height", "0").split()[0])
        except ValueError: h = 0
        if fort(t): kind, h = 5, 11 + rnd.random() * 3
        elif t.get("building") in ("church", "chapel", "cathedral") or t.get("amenity") == "place_of_worship": kind, h = 2, h if h > 3 else 5 + min(7, a ** .5 * .28)
        elif t.get("historic") or t.get("building") in ("palace", "museum", "train_station") or t.get("amenity") in CITY["stately"]: kind, h = 2, h if h > 3 else 4 + 4 * (lv or min(3, 1 + a / 700))
        elif not lv and h <= 3:
            lv = 1 if a < 40 else rnd.choice((1, 2, 2)) if a < 75 else (rnd.choice((2, 2, 3)) if old else rnd.choice((2, 3, 4)) if a < 130 else rnd.choice((6, 6, 7, 7, 8)) if core else rnd.choice((2, 2, 3, 3, 4)) if "low" in CITY and math.hypot(c[0] - CITY["low"][0][0], c[1] - CITY["low"][0][1]) > CITY["low"][1] else rnd.choice((4, 5, 5, 6, 6)))
        if h <= 3: h = 4 + 3.1 * (max(1, min(lv, 22)) - 1) + (0 if lv > 1 else rnd.random() * .8)
        if kind == 0: kind = 1 if old and lv <= 3 and a < 420 else 4 if lv <= 1 else 3 if (a > 700 and u < .28) or (core and u < .12) or t.get("building") in ("office", "hotel", "commercial") else 0
        if kind in (0, 4) and h > 46 and "high" in CITY: kind = 3 if t.get("building") not in ("apartments", "residential") or u < .5 else 0
        blds.append((p, round(min(h, CITY.get("high", 62)) * 2) / 2, kind, a))
print("buildings", len(blds), Counter(b[2] for b in blds), "corners", sum(len(b[0]) for b in blds))
def within(p, x, z): return sum((a[1] > z) != (b[1] > z) and x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0] for a, b in zip(p, p[1:] + p[:1])) % 2 == 1
if "rock" in CITY: ROCK = ring(max(rings(next(e for e in A if e["id"] == CITY["rock"])), key=lambda r: abs(area(r[:-1]))), 1.5); blds = [b for b in blds if not any(within(ROCK, x, z) for x, z in b[0])]
CITY["clear"] = [*CITY["clear"], *((a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, l["wide"] + 4) for l in CITY.get("links", ()) for a, b in zip(l["path"], l["path"][1:]) for f in np.arange(0, 1.001, 10 / math.dist(a, b)))]
blds = [b for b in blds if not any(math.hypot(x - a, z - c) < r for x, z in b[0] for a, c, r in CITY["clear"])]
def canvas(n, mode="L"): im = Image.new(mode, (n, n), 0); return im, ImageDraw.Draw(im), n / SIZE
bh, d, k = canvas(5120)
for p, h, _, _ in sorted(blds, key=lambda b: b[1]): d.polygon([((x + HALF) * k, (z + HALF) * k) for x, z in p], fill=min(255, int(h * 2)))
bh = np.asarray(bh); gap = ndi.distance_transform_edt(bh == 0).astype(np.float32); px = lambda x, z: (min(5119, max(0, int(z + HALF))), min(5119, max(0, int(x + HALF))))

# ---------- the sea ----------
if "sea" in CITY:  # how far every point of the terrain grid is from the coast, positive on land, in eighths of a metre
    PAD = CITY.get("pad", 300); n = SIZE + 2 * PAD; im = Image.new("L", (n, n), 0); d = ImageDraw.Draw(im); at_px = lambda p: (p[0] + HALF + PAD, p[1] + HALF + PAD); coasts = [geo(e) for e in A if e.get("tags", {}).get("natural") == "coastline"] + [geo(m) for e in load("water") if e["id"] == CITY.get("coast") for m in e["members"] if m.get("geometry")]
    for c in coasts: d.line([at_px(p) for p in c], fill=1, width=2)
    parts, _ = ndi.label(np.asarray(im) == 0); 
    if CITY["sea"]: sx, sz = at_px(xy(*CITY["sea"])); water = parts == parts[int(sz), int(sx)]
    else: water = np.zeros((n, n), bool)  # far from the coast, on a wide river
    if "sea2" in CITY: sx, sz = at_px(xy(*CITY["sea2"])); water |= parts == parts[int(sz), int(sx)]  # a peninsula
    for e in load("water") if "canals" in CITY else []:
        if e["id"] in CITY["canals"]: one = Image.new("L", (n, n), 0); [ImageDraw.Draw(one).polygon([at_px(p) for p in q], fill=v) for v, role in ((1, False), (0, True)) for q in ([geo(e)] * (1 - role) if e.get("geometry") else rings(dict(type="multipolygon", members=[dict(m, role="outer") for m in e["members"] if m.get("geometry") and (m.get("role") == "inner") == role])))]; water |= np.asarray(one) > 0
    dist = ndi.gaussian_filter((np.minimum(ndi.distance_transform_edt(~water), 40) - np.minimum(ndi.distance_transform_edt(water), 40)).astype(np.float32), 1.2)
    k = np.linspace(0, SIZE, 2049) + PAD - .5; kz, kx = np.meshgrid(k, k, indexing="ij"); SHORE = np.clip(np.round(128 + 8 * ndi.map_coordinates(dist, (kz, kx), order=1)), 0, 255).astype(np.uint8); print("sea", round(float((SHORE < 128).mean()), 3))
    away = ndi.distance_transform_edt(~water); k = np.linspace(0, SIZE, HN) + PAD - .5; kz, kx = np.meshgrid(k, k, indexing="ij"); off = ndi.map_coordinates(away, (kz, kx), order=1); wild = np.clip((ndi.gaussian_filter(H, 9) - 24) / 24, 0, 1) if "rugged" in CITY else 0; H = np.minimum(H, wild * 1.7 * np.maximum(0, off - 8) + (1 - wild) * 0 + 2.6 + (.5 if "hills" in CITY else .022) * np.maximum(0, off - 12) + .16 * np.maximum(0, off - 550)); H = ndi.gaussian_filter(H, 1.5)  # satellites see the roofs along the water, not the street
    if NAME == "dubai": H = np.where(off > 2, np.maximum(H, 0) * .5 + 2.7, H)  # flat land, a little above the sea
    if NAME == "shanghai": H = np.where(off > 2, 3.6 + np.clip(H, 0, 12) * .12, H)  # as flat as a table; what the satellites saw are towers
    if NAME == "mumbai": H = np.where(off > 2, np.where(H < 14, np.maximum(H, 0) * .42 + 1.9, H - 6.2), H)  # low land between two seas, for a flood that hides some streets and not others
    if "dry" in CITY:
        for a, c, r in CITY["dry"]: s = np.clip((r + 45 - np.hypot(kx - PAD + .5 - HALF - a, kz - PAD + .5 - HALF - c)) / 45, 0, 1); H = np.where(off > 2, np.maximum(H, 7.4 * s * s * (3 - 2 * s)), H)
    if NAME in ("istanbul", "rio"): H = np.where(off > 2, np.maximum(H, 2.4), H)  # Yenikapı was still sea when the heights were measured
    ashore = lambda x, z, n=n: float(dist[min(n - 1, max(0, int(z + HALF + PAD))), min(n - 1, max(0, int(x + HALF + PAD)))])
    if "canals" in CITY: dist = dist[PAD:PAD + SIZE, PAD:PAD + SIZE]; ashore = lambda x, z: float(dist[px(x, z)]); at_grid = lambda a, n: ndi.map_coordinates(a, np.meshgrid(*[np.linspace(0, SIZE, n) - .5] * 2, indexing="ij"), order=1, mode="nearest")
elif "river" in CITY:
    dist = ndi.gaussian_filter((np.minimum(ndi.distance_transform_edt(~WET), 40) - np.minimum(ndi.distance_transform_edt(WET), 40)).astype(np.float32), 1.2); ashore = lambda x, z: float(dist[px(x, z)])
else: ashore = lambda x, z: 99.

# ---------- streets ----------
ways = [e for e in R if e["tags"]["highway"] in HALFW and e["tags"].get("area") != "yes" and (e["id"] in CITY.get("surface", ()) or e["tags"].get("tunnel") != "yes" and not e["tags"].get("layer", "0").startswith("-")) and len(e["nodes"]) == len(e["geometry"])]
if "circuit" in CITY:  # a race track, and the shortest way from it to a street
    drive = [e for e in R if len(e["nodes"]) == len(e["geometry"]) and e["tags"]["highway"] in ("service", "track", "raceway")]; race = [e for e in drive if e["tags"]["highway"] == "raceway"]
    loop = {e["nodes"][0]: e for e in race if e["id"] not in CITY["circuit"]}; first = cur = min(loop, key=lambda n: math.dist(geo(loop[n])[0], xy(41.07440, 23.51585))); LAP = []
    while True:
        LAP += geo(loop[cur])[:-1]; cur = loop[cur]["nodes"][-1]
        if cur == first: break
    street_nodes = {n for w in ways for n in w["nodes"]}; prev = {n: None for e in loop.values() for n in e["nodes"]}; links = defaultdict(list); spot = {n: p for e in drive for n, p in zip(e["nodes"], geo(e))}
    for e in drive:
        for a, b in zip(e["nodes"], e["nodes"][1:]): links[a].append(b); links[b].append(a)
    for _ in range(2):  # two gates
        cost = {n: 0. for n in prev if prev[n] is None}; back, todo, hit = {}, set(cost), None
        while todo:
            n = min(todo, key=cost.get); todo.discard(n)
            if n in street_nodes: hit = n; break
            for m in links[n]:
                c = cost[n] + math.dist(spot[n], spot[m])
                if c < cost.get(m, 1e9): cost[m] = c; back[m] = n; todo.add(m)
        if not hit: break
        path = [hit]
        while path[-1] in back: path.append(back[path[-1]])
        for a, b in zip(path, path[1:]): links[a].remove(b); links[b].remove(a)
        links[path[0]].clear(); street_nodes.discard(path[0]); print("track gate", round(cost[hit]), "m at", [round(v) for v in spot[hit]])
        ways.append(dict(tags=dict(highway="unclassified"), nodes=path, geometry=[next(e["geometry"][e["nodes"].index(n)] for e in drive if n in e["nodes"]) for n in path]))
    HALFW["raceway"] = 6; ways += loop.values(); print("circuit", round(sum(math.dist(a, b) for a, b in zip(LAP, LAP[1:] + LAP[:1]))), "m")
def beside(q, path): return min(math.hypot(q[0] - a[0] - (b[0] - a[0]) * t, q[1] - a[1] - (b[1] - a[1]) * t) for a, b in zip(path, path[1:]) for t in [min(1, max(0, ((q[0] - a[0]) * (b[0] - a[0]) + (q[1] - a[1]) * (b[1] - a[1])) / math.dist(a, b) ** 2))])
for l in CITY.get("links", ()):  # a street over a great bridge, from one corner to another; what runs under its ramps is closed
    path = l["path"]; free = {n: p for w in ways if w["tags"]["highway"] != "pedestrian" for n, p in zip(w["nodes"], geo(w))}; tips = [min(free, key=lambda n: math.dist(free[n], q)) for q in (path[0], path[-1])]; path = l["path"] = [free[tips[0]], *path[1:-1], path[-1] if l.get("loose") else free[tips[1]]]; tips[1] = l["name"] + " end" if l.get("loose") else tips[1]; print("link", l["name"], [[round(v) for v in q] for q in path])
    near_tip = lambda q: min(math.dist(q, path[0]), math.dist(q, path[-1])) < 34; n = len(ways)
    ways = [w for w in ways if not any(not near_tip(q) and beside(q, path) < l["wide"] + 3 for p in [geo(w)] for a, b in zip(p, p[1:]) for q in [(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f) for f in (0, .25, .5, .75, 1)])]; print("closed under it", n - len(ways))
    ways.append(dict(tags=dict(highway="trunk", name=l["name"]), nodes=[tips[0], *(f"{l['name']}{i}" for i in range(len(path) - 2)), tips[1]], geometry=[dict(lat=LAT - p[1] / MLAT, lon=LON + p[0] / MLON) for p in path]))
use = Counter(n for w in ways for n in set(w["nodes"])); ends = {w["nodes"][i] for w in ways for i in (0, -1)}; where = {}; segs = []
for w in ways:
    t = w["tags"]; one = t.get("oneway") in ("yes", "1", "-1") or t.get("junction") == "roundabout"; half = HALFW[t["highway"]]
    if half >= 5 and not one: half += 1.4
    walk = t["highway"] == "pedestrian"; pts, ids = geo(w), w["nodes"]
    if NAME == "istanbul" and "stiklal" not in t.get("name", "") and any(math.dist(p, (-277, -737)) < 420 for p in pts): walk = False  # the lanes round Galata Tower: a mission drives there
    if t.get("oneway") == "-1": pts, ids = pts[::-1], ids[::-1]
    cur = []
    for n, p in zip(ids, pts):
        if not inside(p, 12):
            if len(cur) > 1: segs.append((cur, half, one, walk))
            cur = []; continue
        where[n] = p; cur.append(n)
        if len(cur) > 1 and (use[n] > 1 or n in ends): segs.append((cur, half, one, walk)); cur = [n]
    if len(cur) > 1: segs.append((cur, half, one, walk))
while True:  # join pieces that simply continue each other
    at_node = defaultdict(list)
    for i, s in enumerate(segs):
        at_node[s[0][0]].append(i); at_node[s[0][-1]].append(i)
    gone, new = set(), []
    for n, l in at_node.items():
        if len(l) != 2 or l[0] == l[1] or gone & set(l): continue
        a, b = segs[l[0]], segs[l[1]]
        if a[2:] != b[2:] or abs(a[1] - b[1]) > .9: continue
        if a[0][-1] != n: a, b = b, a
        if a[0][-1] != n or b[0][0] != n:
            if a[2]: continue
            p = a[0] if a[0][-1] == n else a[0][::-1]; q = b[0] if b[0][0] == n else b[0][::-1]
        else: p, q = a[0], b[0]
        if p[0] == q[-1]: continue
        gone |= set(l); new.append((p + q[1:], min(a[1], b[1]), a[2], a[3]))
    if not new: break
    segs = [s for i, s in enumerate(segs) if i not in gone] + new
adj = defaultdict(set)
for s in segs: adj[s[0][0]].add(s[0][-1]); adj[s[0][-1]].add(s[0][0])
seen, best = set(), set()
for n in adj:
    if n in seen: continue
    comp, todo = {n}, [n]
    while todo:
        for m in adj[todo.pop()]:
            if m not in comp: comp.add(m); todo.append(m)
    seen |= comp; best = max(best, comp, key=len)
segs = [s for s in segs if s[0][0] in best]; index = {}; nodes, edges = [], []
def resample(p, step=11):
    out = [p[0]]
    for a, b in zip(p, p[1:]):
        n = max(1, math.ceil(math.hypot(b[0] - a[0], b[1] - a[1]) / step)); out += [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(1, n + 1)]
    return out
length = lambda p: sum(math.hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(p, p[1:]))
alias = {}
def root(n):
    while n in alias: n = alias[n]
    return n
for ids, *_ in segs:  # two corners less than a metre apart are one corner: dropping only the street between them would cut the network
    a, b = root(ids[0]), root(ids[-1])
    if a != b and length([where[n] for n in ids]) < 1: alias[b] = a
for ids, half, one, walk in segs:
    ids = [root(ids[0]), *ids[1:-1], root(ids[-1])]; p = resample(simplify([where[n] for n in ids], .25)); L = length(p)
    if L < 1: continue
    for n in (ids[0], ids[-1]):
        if n not in index: index[n] = len(nodes); nodes.append(where[n])
    room = float(np.percentile([gap[px((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)] for a, b in zip(p, p[1:])], 15)); half = max(1.7, min(half, room - 1.3)); kerb = max(half + .3, min(half + 1.7, room - .55))
    if half < 2.4 and min(gap[px(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f)] for a, b in zip(p, p[1:]) for f in (0, .2, .4, .6, .8, 1)) < 1.25: walk = True  # too tight for a car
    edges.append((index[ids[0]], index[ids[-1]], half, kerb, one, walk, p, L))
print("street nodes", len(nodes), "edges", len(edges), "km", round(sum(e[7] for e in edges) / 1000), "walk", sum(e[5] for e in edges), "oneway", sum(e[4] for e in edges))
wide = defaultdict(list)
for e in edges:
    if e[2] >= 2.4 and not e[5]:
        for a, b in zip(e[6], e[6][1:]):
            for c in {(int((a[0] + (b[0] - a[0]) * f) // 16), int((a[1] + (b[1] - a[1]) * f) // 16)) for f in (0, .5, 1)}: wide[c].append((*a, b[0] - a[0], b[1] - a[1], e[2] * .5 + 1.5))
def aside(x, z):
    """Moves the corner of a house out of the lane it stands in."""
    ci, cj = int(x // 16), int(z // 16)
    for i in (ci - 1, ci, ci + 1):
        for j in (cj - 1, cj, cj + 1):
            for ax, az, dx, dz, need in wide.get((i, j), ()):
                t = min(1, max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); qx, qz = ax + dx * t, az + dz * t; l = math.hypot(x - qx, z - qz)
                if .05 < l < need: x, z = qx + (x - qx) / l * need, qz + (z - qz) / l * need
    return x, z
kept, moved = [], 0
for b in blds:
    p = [aside(*q) for q in b[0]]; moved += p != list(map(tuple, b[0])); old, now = area(b[0]), area(p)
    if now * old > 0 and abs(now) > .35 * abs(old): kept.append((p, *b[1:]))
print("houses out of the road", moved, "dropped", len(blds) - len(kept)); blds = kept
if NAME not in ("athens", "thessaloniki"):  # a few long walls still cut a lane between their corners; the older maps are left as they were published
    from scipy.spatial import cKDTree
    lanes = np.array([(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f) for e in edges if not e[5] for a, b in zip(e[6], e[6][1:]) for f in np.arange(0, 1, .06)]); tree = cKDTree(lanes)
    def cuts(p): return min(tree.query([(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f) for a, b in zip(p, p[1:] + p[:1]) for f in np.arange(0, 1, .05)])[0]) < (2 if NAME != "serres" else 1.05)
    n = len(blds); blds = [b for b in blds if not cuts(b[0])]; print("houses across a lane", n - len(blds))
if "decks" not in CITY and ("river" in CITY or "canals" in CITY):  # streets cross the ice on banks of stone: as wide as the pavement, a little higher in the middle
    im, d, k = canvas(5120); SPANS = []; hump = np.zeros((HN, HN), np.float32); gz, gx = np.meshgrid(g, g, indexing="ij")
    for e in edges:
        run = []
        for q in [*[(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f) for a, b in zip(e[6], e[6][1:]) for f in (0, .25, .5, .75)], e[6][-1], None]:
            if q and inside(q) and ashore(*q) < 11: run.append(q); continue  # from where the ground is as high as it wants to be
            wet = [p for p in run if ashore(*p) < 1]
            if len(wet) > 1:
                d.line([((x + HALF) * k, (z + HALF) * k) for x, z in run], fill=255, width=round(e[3] * 2 + 3)); L = math.dist(wet[0], wet[-1]); SPANS.append((run, e[3] + 1.5, L)); top = min(4.6, L * .035)
                for i in range(0, len(run), 3): s = i / (len(run) - 1); w = np.exp(-((gx - run[i][0]) ** 2 + (gz - run[i][1]) ** 2) / 260); hump = np.maximum(hump, w.astype(np.float32) * top * 4 * s * (1 - s))
            run = []
    bank = ndi.binary_closing(np.asarray(im) > 0, iterations=5); H = np.where(at_grid(bank.astype(np.float32), HN) + (hump > .2) > 0, 3.4, H) + hump; dist = np.where(bank, np.maximum(dist, 12), dist); SHORE = np.clip(np.round(128 + 8 * at_grid(dist, 2049)), 0, 255).astype(np.uint8); print("bridges", len(SPANS), "ice", round(float((SHORE < 128).mean()), 3))
RAISED = []  # bridges with water under them: half width, and x, z and height along the middle
if "decks" in CITY:
    def land(x, z): d = ashore(x, z); return 2.6 + (max(2.6, float(H[tuple(int(round(min(HN - 1, max(0, (v + HALF) / SIZE * (HN - 1))))) for v in (z, x))])) - 2.6) * min(1, max(0, (d - 1.5) / 9))
    def raise_(run, half, top=None, piers=True, loose=False):
        s = [0.]
        for a, b in zip(run, run[1:]): s.append(s[-1] + math.dist(a, b))
        L = s[-1]; ends = [land(*q) if ashore(*q) > 3 else CITY["decks"] for q in (run[0], run[-1])]; free = all(ashore(*q) > 3 for q in (run[0], run[-1])); out = []
        if loose: run, ends = (run, [ends[0], top]) if math.dist(run[0], loose) > math.dist(run[-1], loose) else (run[::-1], [ends[1], top]); s = [0., *np.cumsum([math.dist(a, b) for a, b in zip(run, run[1:])])]
        for q, u in zip(run, s):
            k = u / L; y = ends[0] + (ends[1] - ends[0]) * k
            if top is not None: t = min(1, (u if loose else min(u, L - u)) / min(330, L * .42)); y += (top - y) * t * t * (3 - 2 * t)
            elif free: y += min(CITY.get("arch", 4.6), L * .035) * 4 * k * (1 - k)
            out += [round(q[0], 1), round(q[1], 1), round(y, 2)]
        RAISED.append([round(half, 1), int(piers), *out])
    for e in edges:
        great = next((l for l in CITY.get("links", ()) if e[7] > 200 and all(beside(q, l["path"]) < 1.5 for q in e[6][::4])), None)
        if great: raise_(e[6], great["wide"], great["top"], False, great["path"][-1] if great.get("loose") else False); continue
        run = []
        for q in [*[(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f) for a, b in zip(e[6], e[6][1:]) for f in (0, .5)], e[6][-1], None]:
            if q and inside(q) and ashore(*q) < 11: run.append(q); continue
            if sum(ashore(*p) < 1 for p in run) > 1: raise_(run, e[3] + 1.2)
            run = []
    print("raised bridges", len(RAISED), [(round(q[2]), round(q[3]), len(q) // 3 * 5) for q in RAISED][:40])
if "flows" in CITY:  # streets on steep ground run along terraces, not over steps
    im, d, k = canvas(HN)
    for e in edges:
        if not e[5]: d.line([((x + HALF) * k, (z + HALF) * k) for x, z in e[6]], fill=255, width=2)
    lane = (np.asarray(im) > 0).astype(np.float32); even = ndi.gaussian_filter(H * lane, 1.4) / np.maximum(ndi.gaussian_filter(lane, 1.4), 1e-3); near = np.clip(ndi.gaussian_filter(lane, .8) * 1.8, 0, 1); H = H + (even - H) * near
rd, d, k = canvas(5120)
for e in edges: d.line([((x + HALF) * k, (z + HALF) * k) for x, z in e[6]], fill=255, width=max(2, round(e[2] * 2)))
rd = np.asarray(rd); street = ndi.distance_transform_edt(rd == 0).astype(np.float32)

# ---------- ground: 0 paved, 1 green, 2 bare earth, 3 marble, 4 sports, 5 building ----------
GN = 2048; im, d, k = canvas(GN); woods, parks, digs = [], [], []
def paint(e, v, keep=None):
    for r in rings(e):
        if len(r) < 4: continue
        d.polygon([((x + HALF) * k, (z + HALF) * k) for x, z in r], fill=v)
        if keep is not None: keep.append(r)
kinds = lambda e: (e.get("tags", {}), e["type"] != "node")
for test, v, keep in ((lambda t: t.get("landuse") in ("grass", "forest", "recreation_ground", "meadow") or t.get("leisure") in ("park", "garden", "playground"), 1, parks), (lambda t: t.get("historic") in ("archaeological_site", "ruins") and "building" not in t, 2, digs), (lambda t: t.get("natural") in ("wood", "scrub"), 1, woods), (lambda t: t.get("natural") == "bare_rock", 2, None),
                      (lambda t: t.get("place") == "square" and t.get("leisure") != "park" or t.get("highway") == "pedestrian" and t.get("area") == "yes", 3, None), (lambda t: t.get("leisure") in ("pitch", "stadium"), 4, None)):
    for e in A:
        t, shape = kinds(e)
        if shape and test(t) and (e["type"] == "relation" or e["geometry"][0] == e["geometry"][-1]): paint(e, v, keep)
for p, *_ in blds: d.polygon([((x + HALF) * k, (z + HALF) * k) for x, z in p], fill=5)
if "marble" in CITY: d.line([((x + HALF) * k, (z + HALF) * k) for x, z in CITY["marble"]], fill=3, width=4)
if NAME == "istanbul": d.ellipse([(v + HALF) * k for v in (-277 - 36, -737 - 36, -277 + 36, -737 + 36)], fill=3)  # the square round Galata Tower
ground = np.asarray(im).copy()
if NAME in ("dubai", "cairo", "factory"):  # the desert begins wherever nobody has built
    far = lambda v, n: ndi.zoom(v.astype(np.float32), n / v.shape[0], order=1); ground[(ground == 0) & (far(street, GN) > 26) & (far(gap, GN) > 13)] = 2
if "sea" in CITY: ground[SHORE[:2048, :2048] < 128 - 8 * 5] = 2  # the sea bed
if "river" in CITY and "flows" not in CITY or "frozen" in CITY: ground[SHORE[:2048, :2048] < 122] = 6  # ice
print("ground", {i: round(float((ground == i).mean()), 3) for i in range(6)})

# ---------- trees and lamps ----------
TREE = ["pine", "broadleaf", "cypress", "olive", "palm", "bush", "streetlight"]; trees = []; taken = set()
OPEN = CITY["open"]
def ramp(x, z):
    """Steps and paths that stay free."""
    if "ramp" not in CITY: return False
    ax, az, dx, dz = CITY["ramp"]; t = min(1, max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return math.hypot(x - ax - dx * t, z - az - dz * t) < 10
def view(x, z):
    """Nothing may grow tall between a look-out and what is seen from it."""
    for ax, az, bx, bz, far, wide in CITY["views"]:
        dx, dz = bx - ax, bz - az; L = math.hypot(dx, dz); a = ((x - ax) * dx + (z - az) * dz) / L
        if -14 < a < far and abs((x - ax) * dz - (z - az) * dx) / L < wide + a * .3: return True
    return False
lanes = defaultdict(list)
for e in edges:
    for a, b in zip(e[6], e[6][1:]):
        for c in {(int((a[0] + (b[0] - a[0]) * f) // 16), int((a[1] + (b[1] - a[1]) * f) // 16)) for f in (0, .5, 1)}: lanes[c].append((*a, b[0] - a[0], b[1] - a[1], e[2]))
def in_road(x, z, margin):
    ci, cj = int(x // 16), int(z // 16)
    for i in (ci - 1, ci, ci + 1):
        for j in (cj - 1, cj, cj + 1):
            for ax, az, dx, dz, half in lanes.get((i, j), ()):
                t = min(1, max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)))
                if math.hypot(ax + dx * t - x, az + dz * t - z) < half + margin: return True
    return False
def plant(x, z, kind, yaw=None, gapx=3.):
    if (kind not in (6, 9) or NAME == "shanghai") and (any(math.hypot(x - a, z - b) < r for a, b, r in OPEN) or view(x, z) or ramp(x, z)): return
    if not inside((x, z)) or ashore(x, z) < 1.6 or gap[px(x, z)] < (1.2 if kind == 6 else 2) or in_road(x, z, .45 if kind in (6, 9) else 1.5): return
    c = (int(x // gapx), int(z // gapx))
    if c in taken: return
    taken.add(c); trees.append((x, z, kind, int((yaw if yaw is not None else rnd.random() * 6.283) / 6.2832 * 255) % 256))
for e in edges:  # lamps on alternate sides, and the bitter orange trees of the pavements
    p, L = e[6], e[7]
    if L < 26 or e[3] - e[2] < .7: continue
    run, nxt, side = 0, 10, 1
    for a, b in zip(p, p[1:]):
        l = math.hypot(b[0] - a[0], b[1] - a[1]); dx, dz = (b[0] - a[0]) / l, (b[1] - a[1]) / l
        while nxt < run + l:
            if nxt > L - 8: break
            s, o = nxt - run, e[2] + .55; lamp = side % 3 == 0; sg = 1 if side % 2 else -1; plant(a[0] + dx * s - dz * o * sg, a[1] + dz * s + dx * o * sg, 6 if lamp else 1 + 8 if rnd.random() < .62 else 9, math.atan2(dz * sg, dx * sg) % 6.2832 if lamp else None); nxt += 9 + rnd.random() * 3; side += 1
        run += l
for e in A:
    if e["type"] == "node" and e.get("tags", {}).get("natural") == "tree": plant(*xy(e["lat"], e["lon"]), 1 if rnd.random() < .7 or NAME == "moscow" else 2)
def scatter(polys, per, mix, cap):
    for r in polys:
        xs, zs = [q[0] for q in r], [q[1] for q in r]; m = Image.new("L", (max(1, int(max(xs) - min(xs)) + 1), max(1, int(max(zs) - min(zs)) + 1))); ImageDraw.Draw(m).polygon([(x - min(xs), z - min(zs)) for x, z in r], fill=1); m = np.asarray(m)
        for _ in range(min(cap, int(m.sum() / per))):
            x, z = rnd.random() * m.shape[1], rnd.random() * m.shape[0]
            if m[int(z), int(x)]: plant(x + min(xs), z + min(zs), rnd.choice(mix), None, 4.5)
if NAME == "moscow": WOODS, PARKS, PER = [0, 0, 1, 1, 5], [0, 1, 1, 1, 1, 5], 110
elif NAME == "dubai": WOODS, PARKS, PER = [0, 1, 1], [1, 1, 1, 0], 150
elif NAME == "tbilisi": WOODS, PARKS, PER = [0, 0, 0, 1, 1, 5], [0, 1, 1, 1, 2, 5], 90
else: WOODS, PARKS, PER = [0, 0, 0, 0, 2, 5], [0, 1, 1, 1, 2, 3, 4, 5], 75
scatter(woods, 42, WOODS, 16000); scatter(parks, PER, PARKS, 9000); scatter(digs, 130, [0, 0, 3, 3, 2, 5], 4200)
if trees and NAME not in ("athens", "thessaloniki", "serres"):  # cars cut the corners of its narrow streets: nothing stands close to the kerb at a junction
    from scipy.spatial import cKDTree
    ends = Counter((round(p[0], 1), round(p[1], 1)) for e in edges if not e[5] for p in (e[6][0], e[6][-1])); near = cKDTree([p for p, n in ends.items() if n > 2]).query([t[:2] for t in trees])[0]; n = len(trees); trees = [t for t, d in zip(trees, near) if d > 11 or street[px(*t[:2])] > 1.9]; print("off the corners", n - len(trees))
if NAME == "moscow":  # the tracks of the tram at the ponds, and the square in front of the clock
    trees = [t for t in trees if t[2] == 6 or not (min(math.hypot(t[0] - 1505 - .652 * d, t[1] + 1366 - .758 * d) for d in range(-10, 60, 5)) < 15 or math.hypot(t[0] - 128, t[1] + 330) < 26)]
if NAME in ("harbour", "factory", "capital"): trees = [t for t in trees if t[2] == 6 and not (abs(t[0] - 1500) < 215 and -1730 < t[1] < -1632)]  # their gardens are drawn by hand, and look like nothing of ours
if NAME == "antarctica": trees = [t for t in trees if t[2] == 6][::3]  # nothing grows here
if NAME == "cairo": trees = [t for t in trees if t[2] == 6 or ground[min(2047, int((t[1] + HALF) * 2048 / SIZE)), min(2047, int((t[0] + HALF) * 2048 / SIZE))] != 2 or not (-2560 < t[0] < -860 and t[1] > 20)]; trees = [(*t[:2], 4 if t[2] in (0, 2, 3) else t[2], *t[3:]) for t in trees]  # the desert is bare, and the city grows palms
print("trees", len(trees), Counter(t[2] for t in trees))

# ---------- places ----------
DECKS = []  # the sides of the bridges, where they stand over the ice
for run, half, L in SPANS if "decks" not in CITY and ("river" in CITY or "canals" in CITY) else ():
    for a, b in zip(run[::3], run[3::3]):
        l = math.dist(a, b); nx, nz = -(b[1] - a[1]) / l, (b[0] - a[0]) / l
        for sg in (1, -1):
            if all(dist[px(p[0] + nx * sg * (half + 3), p[1] + nz * sg * (half + 3))] < 0 for p in (a, b)): DECKS.append([round(v, 1) for v in (a[0] + nx * sg * half, a[1] + nz * sg * half, b[0] + nx * sg * half, b[1] + nz * sg * half)])
near = lambda x, z: min(edges, key=lambda e: min((q[0] - x) ** 2 + (q[1] - z) ** 2 for q in e[6]))
cells = defaultdict(list)
for b in blds:
    xs, zs = [q[0] for q in b[0]], [q[1] for q in b[0]]
    for i in range(int(min(xs) // 64), int(max(xs) // 64) + 1):
        for j in range(int(min(zs) // 64), int(max(zs) // 64) + 1): cells[i, j].append(b[0])
indoors = lambda x, z: any(within(p, x, z) for p in cells[x // 64, z // 64])
def kerbs(x, z, r, n):
    """Free spots on the pavement around a point, spread out."""
    out = []
    for e in sorted(edges, key=lambda e: rnd.random()):
        if e[7] < 22 or e[3] - e[2] < .45: continue
        i = len(e[6]) // 2; a, b = e[6][i - 1], e[6][i]; l = math.hypot(b[0] - a[0], b[1] - a[1])
        if math.hypot(a[0] - x, a[1] - z) > r or l < 1: continue
        for sg in (1, -1):
            o = min(e[3] + .1, e[2] + 1.6); q = ((a[0] + b[0]) / 2 - (b[1] - a[1]) / l * o * sg, (a[1] + b[1]) / 2 + (b[0] - a[0]) / l * o * sg)
            if ashore(*q) < 2 or gap[px(*q)] < .7 or "strict" in CITY and indoors(*q) or street[px(*q)] < .3 or any(math.hypot(q[0] - w[0], q[1] - w[1]) < r * .25 for w in out): continue
            out.append((round(q[0], 1), round(q[1], 1))); break
        if len(out) == n: break
    return out
towns, boxes = [], []
for i, name, la, lo in CITY["hoods"]:
    x, z = xy(la, lo); k9 = kerbs(x, z, 230, 10); k9 = k9 if len(k9) > 4 or NAME in OLDER[:5] else kerbs(x, z, 420, 10); k9 = k9 if len(k9) > 4 or NAME in OLDER else kerbs(x, z, 700, 10); towns.append(dict(id=i, name=name, x=round(x), z=round(z), doors=k9[:9])); print(name, len(k9))
    if i not in CITY["nobox"]:
        b = min(kerbs(x, z, 260 if NAME in OLDER else 500, 24), key=lambda q: math.hypot(q[0] - x, q[1] - z) if q not in k9[:9] else 1e9); e = near(*b); q = min(e[6], key=lambda q: math.hypot(q[0] - b[0], q[1] - b[1])); boxes.append(dict(id=i, name=name, x=b[0], z=b[1], yaw=round(math.atan2(q[0] - b[0], q[1] - b[1]), 2)))
find = lambda i, src=A: next(e for e in src if e["id"] == i)
shape = lambda i, src=A, tol=1.5: [[round(a, 1), round(b, 1)] for a, b in ring(max(rings(find(i, src)), key=lambda r: abs(area(r[:-1]))), tol)]
ramparts = []  # the city walls in pieces, without those that a street or a house has replaced
for e in A:
    if e.get("tags", {}).get("barrier") != "city_wall" or e["type"] != "way" or e["id"] in CITY["skip"] or fort(e["tags"]) or any(math.hypot(q[0] - a, q[1] - c) < r for q in geo(e)[:1] for a, c, r in OPEN): continue
    cur = []; line = resample(simplify(geo(e), .6), 7)
    for a, b in zip(line, line[1:]):
        m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        if inside(a, 20) and inside(b, 20) and gap[px(*m)] > .5 and not any(in_road(*q, 1.6) for q in (a, m, b)): cur = cur or [a]; cur.append(b)
        else: ramparts.append(cur); cur = []
    ramparts.append(cur)
quays = []  # the coast inside the map, land on the left
for c in coasts if "sea" in CITY else []:
    cur = []
    for q in resample(simplify(c, .4), 60) + [(1e9, 1e9)]:
        if inside(q, 2): cur.append(q)
        else:
            if len(cur) > 1: quays.append(simplify(cur, .4))
            cur = []
ramparts = [[[round(v, 1) for v in q] for q in simplify(r, .5)] for r in ramparts if len(r) > 1]
json.dump(dict(towns=towns, boxes=boxes, **{n: shape(i, dict(A=A, B=B)[src], tol) for n, (i, src, tol) in CITY["shapes"].items()}, points={n: [round(v, 1) for v in xy(la, lo)] for n, la, lo in CITY["points"]}, **(dict(ramparts=ramparts) if ramparts else {}), **(dict(circuit=[[round(v) for v in q] for q in resample(simplify(LAP + LAP[:1], .5), 25)[:-1]]) if "circuit" in CITY else {}), **(dict(decks=DECKS) if "river" in CITY else {}), **(dict(coast=[[[round(v, 1) for v in q] for q in r] for r in quays]) if "sea" in CITY else {})), open(f"{ROOT}/src/world/theirs/{NAME}.json" if NAME in ("harbour", "factory", "capital") else f"{ROOT}/src/world/{NAME}/places.json", "w"), separators=(",", ":"))

# ---------- write ----------
i16 = lambda v: np.round(np.array(v, dtype=float).reshape(-1) * 10).astype("<i2"); sec = {}
q = np.round(H / .02).astype(np.int32); sec["height"] = np.diff(q, axis=1, prepend=0).astype("<i2"); sec["far"] = np.round(F).astype("<i2"); sec["ground"] = ground.astype(np.uint8)
if "sea" in CITY: sec["ice" if "frozen" in CITY else "shore"] = SHORE
if "river" in CITY: sec["shore" if "flows" in CITY else "ice"] = SHORE
if os.path.isdir(f"{SRC}/rim") and os.listdir(f"{SRC}/rim"):  # mountains too far to model, as the height of the skyline in each direction, in two layers
    rim, rat = mosaic("rim", 8); rim = rim - (LEVEL if "river" in CITY else CITY.get("level", 0)); rim = ndi.gaussian_filter(rim, .6); az = np.radians(np.arange(720) / 2); layers = []
    for d0, d1 in ((28e3, 55e3), (55e3, 118e3)): d = np.arange(d0, d1, 250.)[:, None]; hh = ndi.map_coordinates(rim, rat(np.sin(az) * d, -np.cos(az) * d), order=1, mode="nearest") - d * d / (2 * 7.3e6); layers.append(np.maximum((hh / d).max(0), 0) * 1e4)
    sec["rim"] = np.round(np.array(layers)).astype("<i2"); print("skyline", [round(float(l.max()) / 100, 1) for l in layers], "% steepest, towards", [int(l.argmax() / 2) for l in layers])
sec["nodes"] = i16(nodes); sec["edges"] = np.array([[a, b] for a, b, *_ in edges], dtype="<u2"); sec["shape"] = np.array([[round(e[2] * 20), round(e[3] * 20), e[4] * 1 + e[5] * 2, len(e[6])] for e in edges], dtype=np.uint8 if max(len(e[6]) for e in edges) < 256 else "<u2"); print("points per edge", max(len(e[6]) for e in edges), sec["shape"].dtype); sec["shape"] = sec["shape"].astype("<u2"); sec["line"] = i16([c for e in edges for q in e[6] for c in q])
walls = []; roof = Image.new("F", (5120, 5120), -999.); d = ImageDraw.Draw(roof); level = lambda p: float(ndi.map_coordinates(H, [[(q[1] / SIZE + .5) * (HN - 1) for q in p], [(q[0] / SIZE + .5) * (HN - 1) for q in p]], order=1, mode="nearest").min()); base = [level(b[0]) for b in blds]
for top, p in sorted(((b[1] + g0, b[0]) for b, g0 in zip(blds, base)), key=lambda t: t[0]): d.polygon([(x + HALF, z + HALF) for x, z in p], fill=top)
roof = np.asarray(roof)  # how high the houses reach above the sea: on a slope, neighbours do not start at the same level
for (p, h, kind, a), low in zip(blds, base):
    for (x0, z0), (x1, z1) in zip(p, p[1:] + p[:1]):
        l = math.hypot(x1 - x0, z1 - z0); nx, nz = (z1 - z0) / l, -(x1 - x0) / l; mid = ((x0 + x1) / 2, (z0 + z1) / 2); out = [px(x0 + (x1 - x0) * f + nx * 1.3, z0 + (z1 - z0) * f + nz * 1.3) for f in (.1, .25, .5, .75, .9)]; side = max(0, min(min(127, 2 * (roof[q] - low)) if bh[q] else 0 for q in out)); walls.append(int(side) << 1 | int(min(bh[q] for q in out[1:4]) == 0 and l > 3 and street[px(mid[0] + nx * 2, mid[1] + nz * 2)] < 9))
sec["bld"] = np.array([[len(p), round(h * 2) % 256, kind + (round(h * 2) >> 8) * 16] for p, h, kind, _ in blds], dtype=np.uint8); sec["corner"] = i16([c for b in blds for q in b[0] for c in q]); sec["wall"] = np.array(walls, dtype=np.uint8); print("walls hidden", round(sum(1 for w in walls if w > 1) / len(walls), 2), "to a street", round(sum(w & 1 for w in walls) / len(walls), 2))
sec["tree"] = i16([c for t in trees for c in t[:2]]); sec["treek"] = np.array([[t[2], t[3]] for t in trees], dtype=np.uint8)
body, head = b"", {}
for n, v in sec.items(): v = np.ascontiguousarray(v); body += b"\0" * (-len(body) % 4); head[n] = [len(body), v.size, {1: "u1", 2: "i2"}[v.itemsize] if v.dtype.kind != "u" or v.itemsize == 1 else "u2"]; body += v.tobytes()
j = json.dumps(dict(size=SIZE, heights=HN, far=[FN, FS], ground=GN, **(dict(spans=RAISED) if RAISED else {}), sections=head)).encode(); j += b" " * (-len(j) % 4); raw = struct.pack("<I", len(j)) + j + body; z = gzip.compress(raw, 9, mtime=0); open(f"{ROOT}/public/maps/{NAME}.map", "wb").write(z); print("map", len(raw) // 1024, "KB,", len(z) // 1024, "KB packed")
