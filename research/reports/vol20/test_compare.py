import itertools
import numpy as np
from compare import Graph,policy

def main():
    rows=[('@START',a,.010) for a in 'ABC']+[(a,b,.010) for a in 'ABC' for b in 'ABCD' if a!=b]
    g=Graph(rows,'D');paths=[]
    for p in itertools.permutations('ABC'):
        p=('@START',)+p+('D','@START');x=np.zeros(g.m,dtype=np.int64)
        for a,b in zip(p,p[1:]):x[g.idx[g.names.index(a),g.names.index(b)]]=1
        paths.append(x)
    X=np.array(paths);rng=np.random.default_rng(20)
    for i in range(20):
        c=rng.integers(6,16,size=g.m);c[-1]=0
        L=c-rng.integers(0,4,size=g.m);U=c+rng.integers(0,4,size=g.m);L[-1]=U[-1]=0
        for cost in (c,L,U,(L+U)//2):
            got=g.ranked(cost,6);assert len({tuple(x) for x in got})==6
            assert [int(cost@x) for x in got]==sorted((X@cost).tolist())
        for eps in (0,2):
            for name in ('all','width','candidate','witness','multi4'):
                x,r=policy(g,L,U,c,name,eps)
                assert 0<=int(c@x)-min(X@c)<=eps
                assert 0<=r['regret_ms']<=eps and r['queries']<=np.count_nonzero(U>L)
    print('PASS: 80 k-best and 200 policy checks on 20 exhaustive six-route instances')
if __name__=='__main__':main()
