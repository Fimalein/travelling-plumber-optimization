import itertools,json
import numpy as np
from compare import Graph
from weighted import choose

def main():
    rows=[('@START',a,.010) for a in 'ABC']+[(a,b,.010) for a in 'ABC' for b in 'ABCD' if a!=b]
    g=Graph(rows,'D');paths=[]
    for p in itertools.permutations('ABC'):
        p=('@START',)+p+('D','@START');x=np.zeros(g.m,dtype=np.int64)
        for a,b in zip(p,p[1:]):x[g.idx[g.names.index(a),g.names.index(b)]]=1
        paths.append(x)
    X=np.array(paths);rng=np.random.default_rng(22);out=[]
    for i in range(30):
        c=rng.integers(6,16,size=g.m);c[-1]=0;L=c-rng.integers(0,4,size=g.m);U=c+rng.integers(0,4,size=g.m);L[-1]=U[-1]=0;h=rng.choice([1.,5.,25.],size=g.m)
        ix=np.flatnonzero(U>L);mask=((np.arange(1<<len(ix))[:,None]>>np.arange(len(ix)))&1);cost=mask@h[ix];best=np.inf
        for x in X[(X@c)==min(X@c)]:
            plus=(x==1)&(X==0);minus=(x==0)&(X==1);D=plus@U-minus@L;A=plus*(U-c)+minus*(c-L)
            good=np.all(mask@A[:,ix].T>=D,axis=1);best=min(best,cost[good].min())
        for method in ('unweighted','width_cost','expected_cost','cheap_violation'):
            x,q,r=choose(g,L,U,c,h,method);assert r['regret_ms']==0 and c@x==min(X@c) and r['cost']>=best and len(q)==len(set(q))
            out.append(dict(case=i,method=method,hindsight=float(best),**r))
    print(json.dumps(out))
if __name__=='__main__':main()
