'use strict';
const test=require('node:test'),assert=require('node:assert');
const {createSolver,format,parse,key,unkey,validAnswer}=require('./solver');
const E=createSolver();

// Plain, slow scoring to check the lookup tables against
function slow(a,b){
  a=format(a);b=format(b);let right=0,common=0;
  for(let i=0;i<5;i++)right+=a[i]===b[i];
  for(const c of '012345678')common+=Math.min(a.split(c).length,b.split(c).length)-1;
  return key(right,common-right);
}
test('codes survive a round trip',()=>{for(let g=0;g<E.N;g++)assert.equal(parse(format(g)),g);assert.equal(parse('11239'),-1);assert.equal(parse('1123'),-1)});
test('answers match a plain implementation',()=>{for(let i=0;i<50000;i++){const a=i*7919%E.N,b=i*104729%E.N;assert.equal(E.fb(a,b),slow(a,b))}});
test('known answers',()=>{
  const a=(g,s)=>unkey(E.fb(parse(g),parse(s)));
  assert.deepEqual(a('11234','52057'),{right:0,wrong:1});
  assert.deepEqual(a('12345','54321'),{right:1,wrong:4});
  assert.deepEqual(a('00000','01020'),{right:3,wrong:0});
});
test('4 right and 1 wrong is impossible',()=>{assert.ok(!validAnswer(4,1));assert.ok(!validAnswer(3,3));assert.ok(validAnswer(5,0))});
test('contradictory answers are caught',()=>{const r=E.run({hist:[[0,35],[1,35]],guess:-1,want:0});assert.equal(r.n,0);assert.deepEqual(r.suspect,[0,1])});
test('solves sampled codes in 8 or fewer',()=>{
  for(let i=0;i<60;i++){const s=i*997%E.N,hist=[];
    do{const g=E.run({hist,guess:-1,want:0}).best;hist.push([g,E.fb(g,s)])}while(hist.at(-1)[1]!==35&&hist.length<12);
    assert.equal(hist.at(-1)[1],35);assert.ok(hist.length<=8)}
});
