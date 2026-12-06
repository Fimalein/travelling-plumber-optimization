import itertools
import numpy as np
from certificate import Graph, witness, adaptive, hindsight

def main():
    rows=[('@START',a,0.010) for a in 'ABC']+[(a,b,0.010) for a in 'ABC' for b in 'ABCD' if a!=b]
    g=Graph(rows,'D'); paths=[]
    for p in itertools.permutations('ABC'):
        p=('@START',)+p+('D','@START');x=np.zeros(g.m,dtype=np.int64)
        for a,b in zip(p,p[1:]):x[g.idx[g.names.index(a),g.names.index(b)]]=1
        paths.append(x)
    X=np.array(paths);rng=np.random.default_rng(19)
    for i in range(8):
        c=rng.integers(6,16,size=g.m);c[-1]=0
        L=c-rng.integers(0,4,size=g.m);U=c+rng.integers(0,4,size=g.m);L[-1]=U[-1]=0
        x=X[np.argmin(X@c)]
        assert g.solve(c)@c==x@c
        ix=np.flatnonzero(U>L);gap,y=witness(g,x,L,U)
        assert gap==max(int(U@((x==1)&(z==0))-L@((x==0)&(z==1))) for z in X)
        found=None
        for k in range(len(ix)+1):
            for q in itertools.combinations(ix,k):
                l=L.copy();u=U.copy();l[list(q)]=u[list(q)]=c[list(q)]
                if max(int(u@((x==1)&(z==0))-l@((x==0)&(z==1))) for z in X)<=0:
                    found=k;break
            if found is not None:break
        y,q,gap=adaptive(g,L,U,c);assert gap==0 and c@y==c@x
        res=hindsight(g,L,U,c,x,q,limit=5)
        assert res['status']=='optimal' and res['lower']==res['upper']==found,(res,found)
    print('PASS: 8 exhaustive route/query-subset cases')
if __name__=='__main__':main()
