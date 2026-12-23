'use strict';
// Entropy solver for Mastermind: 5 positions, 8 colours + blank.
// Internally colours are 0-7, blank is 8, and a code is a base-9 number (0 to 59048).
// An answer is stored as key = exact * 6 + colours in common, so 35 means solved.

function core(){
  const N=59049,D=new Uint8Array(N*5),hi=new Uint16Array(N),lo=new Uint8Array(N),ms=new Uint16Array(N),mask=new Uint16Array(N),LG=new Float64Array(N+1);
  const ids=new Map(),cnt=[];
  for(let a=0;a<N;a++){
    for(let i=4,x=a;i>=0;i--){D[a*5+i]=x%9;x=x/9|0}
    hi[a]=a/81|0;lo[a]=a%81;LG[a+1]=Math.log2(a+1);
    const s=[...D.subarray(a*5,a*5+5)];for(const c of s)mask[a]|=1<<c;
    const k=s.sort().join('');if(!ids.has(k)){ids.set(k,cnt.length);const c=new Uint8Array(9);s.forEach(v=>c[v]++);cnt.push(c)}
    ms[a]=ids.get(k);
  }
  // Lookup tables: colours in common, exact matches in the first 3 and last 2 places
  const M=cnt.length,cm=new Uint8Array(M*M),e3=new Uint8Array(729*729),e2=new Uint8Array(81*81);
  for(let a=0;a<M;a++)for(let b=0;b<=a;b++){let t=0;for(let c=0;c<9;c++)t+=Math.min(cnt[a][c],cnt[b][c]);cm[a*M+b]=cm[b*M+a]=t}
  for(let a=0;a<729;a++)for(let b=0;b<729;b++)e3[a*729+b]=(a%9==b%9)+((a/9|0)%9==(b/9|0)%9)+((a/81|0)==(b/81|0));
  for(let a=0;a<81;a++)for(let b=0;b<81;b++)e2[a*81+b]=(a%9==b%9)+((a/9|0)==(b/9|0));
  // Answer key: exact*6 + colours in common. Whites = common - exact. 35 is a win.
  const fb=(g,s)=>(e3[hi[g]*729+hi[s]]+e2[lo[g]*81+lo[s]])*6+cm[ms[g]*M+ms[s]];
  const c=new Int32Array(36);
  function score(g,S){ // expected information in bits
    c.fill(0);const n=S.length,h=hi[g]*729,l=lo[g]*81,m=ms[g]*M;
    for(let i=0;i<n;i++){const s=S[i];c[(e3[h+hi[s]]+e2[l+lo[s]])*6+cm[m+ms[s]]]++}
    let r=0;for(let i=0;i<36;i++)if(c[i])r-=c[i]*LG[c[i]];
    return LG[n]+r/n+(c[35]?1e-6:0);
  }
  // Colours never used so far are interchangeable, so only try them in a fixed order
  function canon(g,used){let nx=0;for(let i=g*5;i<g*5+5;i++){const k=D[i];if(used>>k&1)continue;while(used>>nx&1)nx++;if(k!==nx)return false;used|=1<<k}return true}
  function analyse(S,used,want){
    const n=S.length,top=[];let best=-1,bv=-1e18,done=false;
    if(!n)return{best:-1,top};
    if(n<=2){best=S[0];done=true}
    if(!done&&n<=36)for(const g of S){const v=score(g,S);if(v>bv){bv=v;best=g}let k=0;for(let j=0;j<36;j++)k+=c[j]>0;if(k===n){done=true;best=g;break}}
    if(done&&!want)return{best,top};
    for(let g=0;g<N;g++){if(!canon(g,used))continue;const v=score(g,S);
      if(!done&&v>bv+1e-12){bv=v;best=g}
      if(want&&(top.length<want||v>top[top.length-1].H+1e-12)){let i=top.length;while(i&&top[i-1].H<v-1e-12)i--;top.splice(i,0,{g,H:v,p:c[35]/n});if(top.length>want)top.pop()}}
    if(want&&best>=0){const i=top.findIndex(t=>t.g===best);if(i>=0)top.unshift(top.splice(i,1)[0]);else{const v=score(best,S);top.unshift({g:best,H:v,p:c[35]/n});top.length=Math.min(top.length,want)}}
    return{best,top};
  }
  const ALL=Int32Array.from({length:N},(_,i)=>i),OPEN=['00123','01234','00112','00012','00011','00001','00000'].map(s=>parseInt(s,9));
  const memo=new Map();
  function filter(h){let S=ALL,sizes=[N];for(const[g,k]of h){S=S.filter(s=>fb(g,s)===k);sizes.push(S.length)}return{S,sizes}}
  function run({hist,guess,want}){
    const key=JSON.stringify(hist)+want;let r=memo.get(key);
    if(!r){const{S,sizes}=filter(hist);let used=0;for(const[g]of hist)used|=mask[g];
      r={S,sizes,best:-1,top:[]};
      if(!hist.length){r.best=OPEN[0];r.top=OPEN.map(g=>{const H=score(g,S);return{g,H,p:1/N}})}
      else if(want>=0)Object.assign(r,analyse(S,used,want));
      if(!S.length)r.suspect=hist.map((_,i)=>filter(hist.filter((_,j)=>j!==i)).S.length).map((v,i)=>v?i:-1).filter(i=>i>=0);
      if(memo.size>60)memo.clear();memo.set(key,r)}
    const g=guess>=0?guess:r.best;let dist=null,H=0;
    if(g>=0&&r.S.length){H=score(g,r.S);dist=[...c]}
    return{n:r.S.length,sizes:r.sizes,best:r.best,top:r.top,suspect:r.suspect,cands:r.S.length<=60?[...r.S]:null,g,H,dist};
  }
  return{N,ALL,fb,analyse,run,mask,OPEN};
}

// Text form: 1-8 are colours, 0 is blank, e.g. "11234"
const digits=g=>g.toString(9).padStart(5,'0').split('').map(Number);
const format=g=>digits(g).map(v=>v===8?0:v+1).join('');
const parse=t=>/^[0-8]{5}$/.test(t)?[...t].reduce((x,d)=>x*9+(d==='0'?8:d-1),0):-1;
const key=(right,wrong)=>right*7+wrong;
const unkey=k=>{const right=Math.floor(k/6);return{right,wrong:k%6-right}};
const validAnswer=(r,w)=>r>=0&&w>=0&&r+w<=5&&!(r===4&&w===1);

module.exports={createSolver:core,digits,format,parse,key,unkey,validAnswer};
