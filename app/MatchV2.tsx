"use client";
import { useState } from "react";

const OPENINGS = [
  "你的梦里也有那扇门，但我们最后做了不同的选择。想听听你的结局。",
  "我们都梦见了图书馆和门，只是你选择离开，我选择打开。你醒来后是什么感觉？",
  "第一次遇见和我梦境相似的人，你愿意和我聊聊这扇门吗？",
];

export default function MatchV2({stage,onClose,onOpen,onRespond}:{stage:"analyzing"|"result";onClose:()=>void;onOpen:()=>void;onRespond:(body:string)=>Promise<void>}) {
  return <div className="match-overlay"><div className="match-modal"><button onClick={onClose}>×</button>{stage==="analyzing"?<><span>✦ 正在寻找</span><div className="match-loader">◌</div><h2>正在寻找与你梦境相似的人</h2><p>分析场景　·　情绪　·　结局</p></>:<OpeningComposer onOpen={onOpen} onRespond={onRespond}/>}</div></div>;
}

function OpeningComposer({onOpen,onRespond}:{onOpen:()=>void;onRespond:(body:string)=>Promise<void>}) {
  const [selected,setSelected]=useState(0); const [custom,setCustom]=useState(""); const text=custom.trim()||OPENINGS[selected];
  return <><span>✦ 梦境匹配成功</span><div className="match-orbit"><i>你</i><b>86%</b><i>南</i></div><h2>你们都在梦里<br/><em>寻找一扇门</em></h2><p>相同元素：图书馆 · 门 · 夜晚 · 寻找<br/>不同结局：你打开 / TA 离开</p><div className="opening-copy-list"><small>选择一句开场白，也可以自己编辑</small>{OPENINGS.map((opening,index)=><button key={opening} className={`opening-copy ${selected===index&&!custom.trim()?"selected":""}`} onClick={()=>{setSelected(index);setCustom("")}}>{opening}</button>)}<textarea value={custom} onChange={event=>setCustom(event.target.value)} maxLength={240} placeholder="写一句更像你的开场白……"/></div><button className="secondary" onClick={onOpen}>查看 TA 的梦</button><button className="ai-button" disabled={!text.trim()} onClick={()=>{void onRespond(text)}}>发送梦境回应　→</button></>;
}
