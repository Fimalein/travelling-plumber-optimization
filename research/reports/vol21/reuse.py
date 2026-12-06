"""Vol.21: reuse feasible counterexamples; exact separation at termination."""
import argparse,csv,json,time
from concurrent.futures import ProcessPoolExecutor,as_completed
import numpy as np
from compare import Graph,policy

def cached_policy(g,L,U,c,eps=0,lazy=False,k=4):
    L=L.copy();U=U.copy();pool={};q=[];calls=midcalls=sepcalls=hits=0;t=time.monotonic();x=None
    def put(y):pool.setdefault(y.tobytes(),y)
    def midpoint():
        nonlocal calls,midcalls
        z=g.ranked((L+U)//2)[0];calls+=1;midcalls+=1;put(z);return z
    def score_pool(x,w,width):
        score=np.zeros(g.m)
        for y in pool.values():
            d=int(w@(x-y))-eps
            if d>0:score+=(x!=y)*np.minimum(width,d)/d
        return score
    while True:
        width=U-L
        if x is None or not lazy:x=midpoint()
        w=np.where(x,U,L);score=score_pool(x,w,width)
        if score.max()>0:hits+=1
        else:
            if lazy:
                x=midpoint();w=np.where(x,U,L);score=score_pool(x,w,width)
            if score.max()>0:hits+=1
            else:
                ys=g.ranked(w,k);calls+=1;sepcalls+=1
                gap=int(w@(x-ys[0]))
                if gap<=eps:return x,dict(queries=len(q),regret_ms=gap,oracle_calls=calls,midpoint_calls=midcalls,separation_calls=sepcalls,cache_hits=hits,pool_size=len(pool),seconds=round(time.monotonic()-t,6))
                for y in ys:put(y)
                score=score_pool(x,w,width)
        e=int(np.argmax(np.where(width>0,score,-1)))
        assert width[e]>0 and score[e]>0
        q.append(e);L[e]=U[e]=c[e]

def scenario(args):
    g,delta,seed,eps,name=args;rng=np.random.default_rng(seed);d=np.where(g.base>0,delta,0)
    L=np.maximum(0,g.base-d);U=g.base+d;c=rng.integers(L,U+1,dtype=np.int64)
    meta=dict(delta_ms=delta,seed=seed,epsilon_ms=eps,policy=name,uncertain=int(np.count_nonzero(U>L)))
    try:
        opt=int(c@g.ranked(c)[0])
        if name.startswith(('cache','lazy')):x,r=cached_policy(g,L,U,c,eps,lazy=name.startswith('lazy'),k=int(name[-1]))
        else:x,r=policy(g,L,U,c,name,eps)
        assert 0<=int(c@x)-opt<=eps
        return dict(**meta,status='ok',true_gap_ms=int(c@x)-opt,**r)
    except TimeoutError as e:return dict(**meta,status='oracle_timeout',reason=str(e))

def main():
    p=argparse.ArgumentParser();p.add_argument('csv');p.add_argument('--seeds',type=int,default=3);p.add_argument('--workers',type=int,default=4);p.add_argument('--delta',type=int,nargs='+',default=[1000,5000,15000]);p.add_argument('--epsilon',type=int,nargs='+',default=[0,2000]);p.add_argument('--policies',nargs='+',default=['witness','multi4','cache1','cache4','lazy1','lazy4']);p.add_argument('--missing-only',action='store_true');a=p.parse_args()
    with open(a.csv,encoding='utf-8-sig',newline='') as f:rows=[(r['from'],r['to'],float(r['seconds'])) for r in csv.DictReader(f)]
    g=Graph(rows);jobs=[(g,d,20261206+s,e,n) for d in a.delta for e in a.epsilon for s in range(a.seeds) for n in a.policies if not a.missing_only or d==15000 or (d==5000 and e==2000 and s>0)]
    with ProcessPoolExecutor(max_workers=a.workers) as pool:
        futures=[pool.submit(scenario,j) for j in jobs]
        for f in as_completed(futures):print(json.dumps(f.result()),flush=True)
if __name__=='__main__':main()
