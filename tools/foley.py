"""Run from Kor with the extracted Kenney RPG sounds OGG directory as argument."""
import array, base64, functools, json, math, pathlib, random, subprocess, sys

rate = 24000
rng = random.Random(12)
bank = {}

@functools.lru_cache(None)
def clip(name):
    file = pathlib.Path(sys.argv[1]) / (name + ".ogg")
    samples = array.array("h", subprocess.check_output([
        "ffmpeg", "-loglevel", "error", "-i", str(file), "-ac", "1",
        "-ar", str(rate), "-f", "s16le", "-"]))
    peak = max(map(abs, samples))
    onset = next(i for i,x in enumerate(samples) if abs(x) > peak*.09)
    return [x/peak for x in samples[max(0,onset-72):]]

def render(group, duration, layers, modes=(), punch=0, air=False):
    out = [0.] * round(rate*duration)
    for name, speed, level, delay in layers:
        source = clip(name)
        start = round(delay*rate)
        for i in range(min(len(out)-start,int((len(source)-1)/speed))):
            j = int(i*speed)
            out[i+start] += level*(source[j]+(source[j+1]-source[j])*(i*speed-j))
    low = body = 0.
    for i in range(len(out)):
        t = i/rate
        if air:
            u = t/duration
            low += (.06+.31*math.sin(math.pi*u)**3)*(rng.uniform(-1,1)-low)
            body += .045*(low-body)
            out[i] += (low-body)*math.sin(math.pi*u)**2*.53
        out[i] += punch*math.sin(2*math.pi*(62*t+1.6*(1-math.exp(-42*t))))*math.exp(-29*t)
        for hz, level, decay in modes:
            out[i] += level*math.sin(2*math.pi*hz*t)*math.exp(-t/decay)
        out[i] *= min(1,t/.001,(duration-t)/.055)
    scale = .91/max(map(abs,out))
    pcm = array.array("h",(int(32767*x*scale) for x in out))
    if sys.byteorder != "little": pcm.byteswap()
    bank.setdefault(group,[]).append(base64.b64encode(pcm.tobytes()).decode())

for i in range(8):
    render("step",.35,[(f"footstep0{i}",.92,.86,0),("beltHandle1",.82+i*.03,.09,.036),
        ("cloth4",1.2,.07,.014)],punch=.14)
for i in range(3):
    render("swing",.29,[("cloth"+str(i+1),1.32,.22,0)],air=True)
    render("hit",.54,[("chop",.83+i*.07,.8,0),("knifeSlice2",.82+i*.08,.36,.007),
        ("metalPot3",1.47,.15,.014)],[(735+i*35,.06,.09),(2234,.045,.14)],.29)
    render("block",.76,[("metalPot1" if i==1 else "metalPot3",.62+i*.07,.68,0),
        ("chop",.59,.62,.003),("metalLatch",.85,.18,.05)],
        [(266,.12,.13),(536,.09,.18),(1318,.045,.15)],.31)
render("parry",1.04,[("metalPot3",1.14,.52,0),("chop",.9,.54,0),("drawKnife2",1.2,.28,.015)],
    [(832,.09,.19),(1794,.075,.27),(2896,.04,.18),(1801,.041,.24)],.22)
render("break",.91,[("chop",.65,.89,0),("metalPot2",.94,.53,.046),("metalLatch",.7,.38,.16),
    ("dropLeather",.82,.64,.28)],punch=.34)
render("raise",.32,[("handleSmallLeather",1.24,.72,0),("metalLatch",.87,.35,.062)])
render("lower",.32,[("cloth4",1.18,.65,0),("beltHandle1",1.1,.28,.05)])
render("fall",.58,[("dropLeather",.8,.85,0),("metalLatch",.64,.4,.04),("footstep03",.65,.6,0)],punch=.28)
pathlib.Path("assets/foley.json").write_text(json.dumps(dict(rate=rate,bank=bank),separators=(",",":")))
