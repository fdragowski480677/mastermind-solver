#!/usr/bin/env node
'use strict';
const readline=require('node:readline');
const {createSolver,digits,format,parse,key,unkey,validAnswer}=require('./solver');

const ROUNDS=12,WIN=35,TOTAL=59049,LOG=Math.log2;
const colour=process.env.FORCE_COLOR||(process.stdout.isTTY&&!process.env.NO_COLOR&&process.env.TERM!=='dumb');
const paint=(codes,t)=>colour?`\x1b[${codes}m${t}\x1b[0m`:t;
const bold=t=>paint('1',t),dim=t=>paint('2',t),accent=t=>paint('1;33',t);
const num=n=>n.toLocaleString('en-US'),say=(t='')=>console.log(t);

// red, orange, yellow, green, blue, purple, white, black: [background, text] in the 256-colour palette
const PEGS=[[160,231],[208,16],[226,16],[34,16],[27,231],[91,231],[231,16],[236,231]];
const peg=v=>v===8?paint('2','(0)'):paint(`1;48;5;${PEGS[v][0]};38;5;${PEGS[v][1]}`,` ${v+1} `);
const pegs=g=>colour?digits(g).map(peg).join(' '):format(g).split('').join(' ');
const dots=k=>{const{right,wrong}=unkey(k);return'●'.repeat(right)+'○'.repeat(wrong)+dim('·'.repeat(5-right-wrong))};
const answerText=k=>{const{right,wrong}=unkey(k);return`${right} right place, ${wrong} wrong place`};
const bar=(x,w=24)=>'█'.repeat(Math.max(1,Math.round(x*w)));

let solver;
const engine=()=>solver??=createSolver();
const look=(hist,guess=-1,want=6)=>engine().run({hist,guess,want});

let input,lines;
async function ask(prompt){
  if(!input){input=readline.createInterface({input:process.stdin,output:process.stdout,terminal:!!process.stdin.isTTY});lines=input[Symbol.asyncIterator]()}
  input.setPrompt(prompt);input.prompt();
  const{value,done}=await lines.next();
  if(done){say();quit()}
  return value.trim().toLowerCase();
}
function quit(){input?.close();process.exit(0)}

function row(i,g,k,before,after){
  const gain=LOG(before/after);
  say(`${String(i).padStart(3)}  ${pegs(g)}   ${dots(k)}   ${k===WIN?accent('solved'):`${num(after)} left`}${k!==WIN?dim(`  -${gain.toFixed(2)} bits`):''}`);
}
function showTop(r){
  say(dim('     guess             expected bits     chance it is the code'));
  for(const t of r.top)say(`     ${pegs(t.g)}   ${t.H.toFixed(2)} ${bar(t.H/4.32,12).padEnd(12)}  ${t.p?(t.p*100).toFixed(t.p<.1?2:0)+'%':'0%'}`);
}
function showAnswers(r){
  say(`     Possible answers to ${pegs(r.g)}  (${r.H.toFixed(2)} bits expected)`);
  const list=r.dist.map((c,k)=>({c,k})).filter(d=>d.c).sort((a,b)=>b.c-a.c);
  for(const d of list)say(`     ${dots(d.k)}  ${(d.c/r.n*100).toFixed(1).padStart(5)}%  ${LOG(r.n/d.c).toFixed(2).padStart(5)} bits  ${bar(d.c/list[0].c)}`);
}
function showCodes(r){
  if(!r.cands)return say(`     ${num(r.n)} codes still fit. The list is shown at 60 or fewer.`);
  for(let i=0;i<r.cands.length;i+=3)say('     '+r.cands.slice(i,i+3).map(pegs).join('     '));
}

async function help(){
  say(bold('\nHelp me solve')+'  Play the suggested guess in your game, then type the answer.');
  const menu=`     ${bold('1 2')}  the answer: 1 right place, 2 wrong place    ${bold('11234')}  I played this instead
     ${bold('t')} top guesses   ${bold('d')} possible answers   ${bold('l')} codes left   ${bold('u')} undo   ${bold('n')} new game   ${bold('q')} quit   ${bold('?')} this list`;
  say(menu);
  let hist=[],own=-1,shown='';
  for(;;){
    const last=hist.at(-1);
    if(last&&last[1]===WIN||hist.length>=ROUNDS){
      say(last[1]===WIN?accent(`\nSolved in ${hist.length}.`):'\nAll 12 rounds used.');
      const a=await ask('n new game, u undo, q quit > ');
      if(a==='q')quit();
      if(a==='u')hist.pop();else if(a==='n'||a==='')hist=[];
      own=-1;shown='';continue;
    }
    const r=look(hist,own),state=hist.join()+own;
    if(!r.n){
      say(accent('\nNo code fits all these answers.')+` At least one was entered wrong.${r.suspect.length?` Check guess ${r.suspect.map(i=>i+1).join(' or ')} first.`:''}`);
      hist.forEach(([g,k],i)=>say(`${String(i+1).padStart(3)}  ${pegs(g)}   ${dots(k)}`));
    }else if(shown!==state){
      say(`\n${String(hist.length+1).padStart(3)}  ${pegs(r.g)}   ${dim(`${own<0?'suggested':'your guess'}, ${r.H.toFixed(2)} bits expected, ${num(r.n)} ${r.n===1?'code fits':'codes fit'}`)}`);
    }
    shown=state;
    const a=await ask(r.n?'     answer > ':'     u undo, n new game, q quit > ');
    if(a==='q')quit();
    else if(a==='n'){hist=[];own=-1;shown=''}
    else if(a==='u'){if(own>=0)own=-1;else if(hist.length)hist.pop();else say('     Nothing to undo.');shown=''}
    else if(!r.n)continue;
    else if(a==='?')say(menu);
    else if(a==='t')showTop(r);
    else if(a==='d')showAnswers(r);
    else if(a==='l')showCodes(r);
    else if(parse(a.replace(/\s/g,''))>=0)own=parse(a.replace(/\s/g,''));
    else{
      const m=a.match(/^(\d)[\s,]*(\d)$/);
      if(!m||!validAnswer(+m[1],+m[2])){say('     Type two numbers, right place then wrong place, such as 1 2. Type ? for all commands.');continue}
      const k=key(+m[1],+m[2]);hist.push([r.g,k]);own=-1;
      row(hist.length,r.g,k,r.n,r.dist[k]);
    }
  }
}

function watch(text){
  const secret=text===undefined?Math.floor(Math.random()*TOTAL):parse(text);
  if(secret<0){console.error('A code is 5 digits from 0 to 8, where 0 is blank. Example: 52057');process.exitCode=1;return}
  say(`\nSecret  ${pegs(secret)}\n`);
  const hist=[];
  while(hist.length<ROUNDS){
    const r=look(hist,-1,0),k=engine().fb(r.best,secret);
    hist.push([r.best,k]);row(hist.length,r.best,k,r.n,r.dist[k]);
    if(k===WIN)return say(accent(`\nSolved in ${hist.length}.`));
  }
}

async function play(){
  say(bold('\nI play')+'  Crack the hidden code in 12 rounds. Type 5 digits: 1-8 are colours, 0 is blank.');
  say(`     ${bold('h')} hint   ${bold('l')} codes left   ${bold('g')} give up   ${bold('q')} quit`);
  say('     Colours: '+(colour?[0,1,2,3,4,5,6,7,8].map(peg).join(' '):'1 red, 2 orange, 3 yellow, 4 green, 5 blue, 6 purple, 7 white, 8 black, 0 blank')+'\n');
  for(;;){
    const secret=Math.floor(Math.random()*TOTAL),hist=[];let out=false;
    while(!out&&hist.length<ROUNDS&&hist.at(-1)?.[1]!==WIN){
      const a=(await ask(`${String(hist.length+1).padStart(3)}  guess > `)).replace(/\s/g,'');
      if(a==='q')quit();
      else if(a==='g')out=true;
      else if(a==='h')showTop(look(hist));
      else if(a==='l')showCodes(look(hist,-1,0));
      else if(parse(a)<0)say('     Type 5 digits from 0 to 8, such as 11234.');
      else{
        const g=parse(a),r=look(hist,g,0),k=engine().fb(g,secret);
        hist.push([g,k]);row(hist.length,g,k,r.n,r.dist[k]);
        say(dim(`     ${answerText(k)}. You could expect ${r.H.toFixed(2)} bits.`));
      }
    }
    say(hist.at(-1)?.[1]===WIN?accent(`\nYou got it in ${hist.length}.`):`\nThe code was ${pegs(secret)}`);
    if((await ask('Enter for another game, q to quit > '))==='q')quit();
    say();
  }
}

function bench(){
  const E=engine(),hist=Array(ROUNDS+1).fill(0),t=Date.now();let guesses=0,solved=0,shown=0;
  say(`Solving all ${num(TOTAL)} codes. This takes about a minute.`);
  (function rec(S,used,depth){
    const g=depth===1?E.OPEN[0]:E.analyse(S,used,0).best,parts={};
    for(const s of S)(parts[E.fb(g,s)]??=[]).push(s);
    guesses+=S.length;
    for(const k in parts){
      if(+k===WIN){hist[depth]++;solved++;
        if(process.stderr.isTTY&&solved-shown>600){shown=solved;process.stderr.write(`\r${Math.round(solved/TOTAL*100)}%`)}}
      else rec(Int32Array.from(parts[k]),used|E.mask[g],depth+1);
    }
  })(E.ALL,0,1);
  if(process.stderr.isTTY)process.stderr.write('\r    \r');
  const top=Math.max(...hist);
  hist.forEach((n,i)=>n&&say(`${String(i).padStart(3)}  ${num(n).padStart(7)}  ${bar(n/top,40)}`));
  say(`\nAverage ${(guesses/TOTAL).toFixed(3)} guesses, never more than ${hist.findLastIndex(n=>n)}. Took ${((Date.now()-t)/1000).toFixed(0)} s.`);
}

const USAGE=`Mastermind solver: 5 positions, 8 colours plus blank, 12 rounds

  node mastermind.js              choose from a menu
  node mastermind.js help         get suggestions for a real game
  node mastermind.js watch [code] watch it solve a code (random if none given)
  node mastermind.js play         guess a hidden code yourself
  node mastermind.js bench        solve every possible code and show the results

Codes are 5 digits: 1-8 are colours, 0 is blank. Example: 52057`;

async function main([cmd,arg]){
  if(cmd===undefined){
    say(bold('\nMastermind solver')+'\n  1  Help me solve a real game\n  2  Watch it crack a code\n  3  I play');
    cmd={1:'help',2:'watch',3:'play',q:'quit'}[await ask('Choose 1, 2 or 3 > ')];
    if(cmd==='quit')quit();
    if(cmd==='watch'){arg=(await ask('Secret code, or Enter for a random one > ')).replace(/\s/g,'')||undefined}
  }
  if(cmd==='help')await help();
  else if(cmd==='play')await play();
  else if(cmd==='watch')watch(arg);
  else if(cmd==='bench')bench();
  else{say(USAGE);if(cmd&&!['-h','--help'].includes(cmd))process.exitCode=1}
  input?.close();
}
main(process.argv.slice(2));
