"""Weighted query selection, Vol.22. Costs are synthetic measurement burdens."""
import argparse,csv,json,time,itertools
from concurrent.futures import ProcessPoolExecutor,as_completed
import numpy as np
from compare import Graph

def gain(width,d,expected):
    z=width/d
    if not expected:return np.minimum(1,z)
    return np.where(z<=1,z/2,1-1/(2*np.maximum(z,1)))

def choose(g,L,U,c,h,method,eps=0):
    L=L.copy();U=U.copy();pool={};x=None;queries=[];calls=0;t=time.monotonic()
    def midpoint():
        nonlocal calls
        y=g.ranked((L+U)//2)[0];calls+=1;pool[y.tobytes()]=y;return y
    def scores(x,w,b):
        s=np.zeros(g.m)
        for y in pool.values():
            d=int(w@(x-y))-eps
            if d>0:s+=(x!=y)*gain(b,d,method=='expected_cost')
        return s/h if method!='unweighted' else s
    while True:
        b=U-L
        if x is None:x=midpoint()
        w=np.where(x,U,L);s=scores(x,w,b)
        if s.max()<=0:
            x=midpoint();w=np.where(x,U,L);s=scores(x,w,b)
            if s.max()<=0:
                ys=g.ranked(w,4);calls+=1;gap=int(w@(x-ys[0]))
                if gap<=eps:return x,queries,dict(queries=len(queries),cost=float(h[queries].sum()),oracle_calls=calls,regret_ms=gap,seconds=time.monotonic()-t)
                for y in ys:pool[y.tobytes()]=y
                s=scores(x,w,b)
        if method=='cheap_violation':s=np.where(s>0,1/h,0)
        e=int(np.argmax(np.where(b>0,s,-1)));assert b[e]>0 and s[e]>0
        queries.append(e);L[e]=U[e]=c[e]

def burden(g,kind,seed):
    if kind=='uniform':return np.ones(g.m)
    if kind=='duration':return np.maximum(g.base/1000,1.)
    if kind=='heterogeneous':return np.random.default_rng(seed+100000).choice([1.,5.,25.],size=g.m)
    raise ValueError(kind)

def scenario(args):
    g,delta,seed,kind,method=args;rng=np.random.default_rng(seed);d=np.where(g.base>0,delta,0);L=np.maximum(0,g.base-d);U=g.base+d;c=rng.integers(L,U+1,dtype=np.int64);h=burden(g,kind,seed)
    opt=int(c@g.ranked(c)[0]);x,q,r=choose(g,L,U,c,h,method)
    assert r['regret_ms']==0 and int(c@x)==opt
    return dict(delta_ms=delta,seed=seed,burden=kind,method=method,total_cost=float(h[U>L].sum()),**r)

def main():
    p=argparse.ArgumentParser();p.add_argument('csv');p.add_argument('--workers',type=int,default=4);p.add_argument('--seeds',type=int,default=3);p.add_argument('--delta',type=int,nargs='+',default=[1000,5000]);a=p.parse_args()
    with open(a.csv,encoding='utf-8-sig',newline='') as f:rows=[(r['from'],r['to'],float(r['seconds'])) for r in csv.DictReader(f)]
    g=Graph(rows);jobs=[(g,d,20261206+s,k,m) for d in a.delta for s in range(a.seeds) for k in ('uniform','duration','heterogeneous') for m in ('unweighted','width_cost','expected_cost','cheap_violation')]
    with ProcessPoolExecutor(max_workers=a.workers) as pool:
        fs={pool.submit(scenario,j):j for j in jobs}
        for f in as_completed(fs):
            try:print(json.dumps(f.result()),flush=True)
            except TimeoutError as e:
                _,d,s,k,m=fs[f];print(json.dumps(dict(delta_ms=d,seed=s,burden=k,method=m,status='timeout',reason=str(e))),flush=True)
if __name__=='__main__':main()
