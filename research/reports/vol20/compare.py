"""Vol.20: paired query-policy simulation; no game measurements bundled."""
import argparse,csv,heapq,itertools,json,time
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from scipy.optimize import linear_sum_assignment

class Graph:
    def __init__(self,rows,finish='Rainbow Road'):
        self.names=sorted({a for a,b,c in rows}|{b for a,b,c in rows});self.n=len(self.names)
        self.root=self.names.index('@START');self.end=self.names.index(finish)
        self.edges=[(self.names.index(a),self.names.index(b)) for a,b,c in rows]+[(self.end,self.root)]
        self.base=np.array([round(c*1000) for a,b,c in rows]+[0],dtype=np.int64)
        self.m=len(self.edges);self.idx={e:i for i,e in enumerate(self.edges)}
        assert len(self.idx)==self.m and all(a!=b for a,b in self.edges)
    def ranked(self,c,k=1,limit=10):
        C=np.full((self.n,self.n),np.inf);heap=[];serial=itertools.count();t=time.monotonic();out=[]
        for (a,b),v in zip(self.edges,c):C[a,b]=v
        def push(fix,ban):
            A=C.copy()
            for a,b in ban:A[a,b]=np.inf
            for a,b in fix:
                v=A[a,b];A[a,:]=np.inf;A[:,b]=np.inf;A[a,b]=v
            try:r,s=linear_sum_assignment(A)
            except ValueError:return
            heapq.heappush(heap,(int(A[r,s].sum()),next(serial),fix,ban,s))
        push(((self.end,self.root),),())
        while heap and len(out)<k:
            if time.monotonic()-t>limit:raise TimeoutError('oracle')
            val,_,fix,ban,s=heapq.heappop(heap);unseen=set(range(self.n));cycles=[];fs=set(fix)
            while unseen:
                a=min(unseen);cyc=[]
                while a in unseen:unseen.remove(a);cyc.append(a);a=int(s[a])
                cycles.append(cyc)
            if len(cycles)==1:
                x=np.zeros(self.m,dtype=np.int64)
                for a,b in enumerate(s):x[self.idx[a,int(b)]]=1
                assert int(c@x)==val;out.append(x)
                if len(out)==k:break
            br=min(([(a,int(s[a])) for a in cyc if (a,int(s[a])) not in fs] for cyc in cycles),key=len)
            for i,e in enumerate(br):push(fix+tuple(br[:i]),ban+(e,))
        if not out:raise ValueError('no feasible route')
        return out

def policy(g,L,U,c,name,eps=0):
    L=L.copy();U=U.copy();q=[];calls=0;t=time.monotonic()
    if name=='all':
        q=list(np.flatnonzero(U>L));L[q]=U[q]=c[q]
    while True:
        x=g.ranked((L+U)//2)[0];calls+=1
        w=np.where(x,U,L);ys=g.ranked(w,4 if name=='multi4' else 1);calls+=1
        gaps=[int(w@(x-y)) for y in ys];gap=gaps[0]
        if gap<=eps:return x,dict(queries=len(q),regret_ms=gap,oracle_calls=calls,seconds=round(time.monotonic()-t,6))
        width=U-L;diff=(x!=ys[0])&(width>0);assert np.any(diff)
        if name=='width':score=width
        elif name=='candidate':score=width*(1+x)
        elif name=='witness':score=width*diff
        elif name=='multi4':
            score=np.zeros(g.m)
            for y,d in zip(ys,gaps):
                if d>eps:score+=(x!=y)*np.minimum(width,d-eps)/(d-eps)
        else:raise ValueError(name)
        e=int(np.argmax(np.where(width>0,score,-1)));assert width[e]>0 and score[e]>0
        q.append(e);L[e]=U[e]=c[e]

def scenario(args):
    g,delta,seed,eps=args;rng=np.random.default_rng(seed);d=np.where(g.base>0,delta,0)
    L=np.maximum(0,g.base-d);U=g.base+d;c=rng.integers(L,U+1,dtype=np.int64);opt=int(c@g.ranked(c)[0]);out=[]
    for name in ['all','width','candidate','witness','multi4']:
        x,r=policy(g,L,U,c,name,eps);assert 0<=int(c@x)-opt<=eps
        out.append(dict(delta_ms=delta,seed=seed,epsilon_ms=eps,policy=name,uncertain=int(np.count_nonzero(U>L)),true_gap_ms=int(c@x)-opt,**r))
    return out

def main():
    p=argparse.ArgumentParser();p.add_argument('csv');p.add_argument('--seeds',type=int,default=3);p.add_argument('--workers',type=int,default=4);p.add_argument('--delta',type=int,nargs='+',default=[1000,5000,15000]);p.add_argument('--epsilon',type=int,nargs='+',default=[0]);a=p.parse_args()
    with open(a.csv,encoding='utf-8-sig',newline='') as f:rows=[(r['from'],r['to'],float(r['seconds'])) for r in csv.DictReader(f)]
    g=Graph(rows);jobs=[(g,d,20261206+s,e) for d in a.delta for e in a.epsilon for s in range(a.seeds)]
    with ProcessPoolExecutor(max_workers=a.workers) as pool:
        for out in pool.map(scenario,jobs):
            for r in out:print(json.dumps(r),flush=True)
if __name__=='__main__':main()
