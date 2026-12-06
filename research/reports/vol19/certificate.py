"""Vol. 19: interval verification of directed Hamiltonian paths.
Input: locally authorized from,to,seconds CSV, including @START rows.
Costs are integer milliseconds. Simulated realizations, not new game measurements.
"""
import argparse,csv,heapq,itertools,json,time
import numpy as np
from scipy.optimize import linear_sum_assignment,milp,Bounds,LinearConstraint

class Graph:
    def __init__(self,rows,finish='Rainbow Road'):
        names=sorted({a for a,b,c in rows}|{b for a,b,c in rows})
        if '@START' not in names or finish not in names: raise ValueError('missing start/finish')
        self.names=names;self.n=len(names);self.root=names.index('@START');self.end=names.index(finish)
        self.edges=[(names.index(a),names.index(b)) for a,b,c in rows]+[(self.end,self.root)]
        self.base=np.array([round(c*1000) for a,b,c in rows]+[0],dtype=np.int64)
        self.m=len(self.edges);self.idx={e:i for i,e in enumerate(self.edges)}
        if len(self.idx)!=self.m or any(a==b for a,b in self.edges):raise ValueError('invalid edges')
    def solve(self,c,limit=10):
        C=np.full((self.n,self.n),np.inf);t=time.monotonic();heap=[];serial=itertools.count()
        for (a,b),v in zip(self.edges,c):C[a,b]=v
        def push(fixed,banned):
            A=C.copy()
            for a,b in banned:A[a,b]=np.inf
            for a,b in fixed:
                v=A[a,b];A[a,:]=np.inf;A[:,b]=np.inf;A[a,b]=v
            try:r,s=linear_sum_assignment(A)
            except ValueError:return
            heapq.heappush(heap,(int(A[r,s].sum()),next(serial),fixed,banned,s))
        push(((self.end,self.root),),())
        while heap:
            if time.monotonic()-t>limit:raise TimeoutError('route oracle')
            val,_,fix,ban,s=heapq.heappop(heap);unseen=set(range(self.n));cycles=[]
            while unseen:
                a=min(unseen);cyc=[]
                while a in unseen:unseen.remove(a);cyc.append(a);a=int(s[a])
                cycles.append(cyc)
            if len(cycles)==1:
                x=np.zeros(self.m,dtype=np.int64)
                for a,b in enumerate(s):x[self.idx[a,int(b)]]=1
                assert int(c@x)==val
                return x
            fs=set(fix);br=min(([(a,int(s[a])) for a in cyc if (a,int(s[a])) not in fs] for cyc in cycles),key=len)
            for i,e in enumerate(br):push(fix+tuple(br[:i]),ban+(e,))
        raise ValueError('no feasible route')

def witness(g,x,L,U):
    w=np.where(x,U,L);y=g.solve(w);return int(w@(x-y)),y

def adaptive(g,L,U,c,eps=0):
    L=L.copy();U=U.copy();q=[]
    while True:
        x=g.solve((L+U)//2);gap,y=witness(g,x,L,U)
        if gap<=eps:return x,q,gap
        diff=np.flatnonzero((x!=y)&(U>L));assert len(diff)
        e=max(diff,key=lambda i:(U[i]-L[i],-i));q.append(int(e));L[e]=U[e]=c[e]

def hindsight(g,L,U,c,x,initial_q,eps=0,limit=12):
    # Restricted master: each counterexample contributes a covering inequality.
    # Feasible master solutions need full separation before certification.
    start=time.monotonic();cuts=[];rhs=[];lb=0;best=list(initial_q);status='limit'
    # An adaptive certificate is a valid upper bound only for this fixed route.
    def check(q):
        l=L.copy();u=U.copy();l[q]=u[q]=c[q];return witness(g,x,l,u)
    if check(best)[0]>eps:best=list(np.flatnonzero(U>L))
    uncertain=(U>L).astype(float)
    while time.monotonic()-start<limit:
        if not cuts:q=[];lb=0
        else:
            r=milp(np.ones(g.m),integrality=np.ones(g.m),bounds=Bounds(0,uncertain),constraints=LinearConstraint(np.array(cuts),rhs,np.inf),options={'time_limit':max(.01,limit-(time.monotonic()-start)),'mip_rel_gap':0.0})
            bound=getattr(r,'mip_dual_bound',None)
            if bound is not None and np.isfinite(bound):lb=max(lb,int(np.ceil(bound-1e-7)))
            if r.status!=0:break
            q=list(np.flatnonzero(r.x>.5));lb=max(lb,len(q))
        gap,y=check(q)
        if gap<=eps:best=q;status='optimal';break
        plus=(x==1)&(y==0);minus=(x==0)&(y==1)
        a=plus*(U-c)+minus*(c-L);b=int(U@plus-L@minus)-eps
        assert int(a[q].sum())<b and a.sum()>=b
        cuts.append(a);rhs.append(b)
    assert check(best)[0]<=eps
    return {'lower':lb,'upper':len(best),'status':status,'cuts':len(cuts),'seconds':round(time.monotonic()-start,3)}

def run(g,delta,seed,limit):
    rng=np.random.default_rng(seed);d=np.where(g.base>0,delta,0);L=np.maximum(0,g.base-d);U=g.base+d;c=rng.integers(L,U+1,dtype=np.int64)
    xstar=g.solve(c);x,q,gap=adaptive(g,L,U,c)
    assert int(c@x)==int(c@xstar)
    cert=hindsight(g,L,U,c,xstar,q,limit=limit)
    return {'delta_ms':delta,'seed':seed,'uncertain':int(np.count_nonzero(U>L)),'adaptive_queries':len(q),'regret_ms':gap,'hindsight':cert}

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('csv');p.add_argument('--limit',type=float,default=12);p.add_argument('--delta',type=int,nargs='+',default=[1000,5000,15000]);a=p.parse_args()
    with open(a.csv,encoding='utf-8-sig',newline='') as f:rows=[(r['from'],r['to'],float(r['seconds'])) for r in csv.DictReader(f)]
    g=Graph(rows);print(json.dumps({'vertices':g.n,'edges':g.m}),flush=True)
    for d in a.delta:print(json.dumps(run(g,d,20261206,a.limit)),flush=True)
