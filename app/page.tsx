"use client";

import { useEffect, useState, type MouseEvent } from "react";
import * as React from "react";
import ProfileLiveV2 from "./ProfileLiveV2";
import AnalysisLiveV2 from "./AnalysisLiveV2";
import MatchV2 from "./MatchV2";
import UserProfileV2 from "./UserProfileV2";
import { DREAM_MOODS, DREAM_TAG_SUGGESTIONS, normalizeDreamTags, validateDreamMetadata } from "./create/metadata";
import Avatar, { DEFAULT_AVATAR } from "./Avatar";
import { deriveDreamTitle } from "./create/title";

type Tab = "community" | "analysis" | "create" | "messages" | "profile";
type CommentItem = string | { id?:number; body:string; createdAt?:string; userId?:number; parentId?:number|null; likes?:number; liked?:boolean; user?:{id?:number;displayName:string;avatar:string} };
type Post = { id:number; title:string; mood:string; text:string; user:string; userId?:number; avatar:string; likes:number; saves:number; tags:string[]; image:string; createdAt?:string; media?:Array<{type:string;url:string|null;thumbnailUrl:string|null;status:string}>; comments:CommentItem[]; ai?:boolean };

type ApiDream = { id:number; title:string; rawText:string; mood:string; tags:string[]|string|null; imageUrl:string|null; videoUrl?:string|null; likes?:number; saves?:number; liked?:boolean; saved?:boolean; status?:string; visibility?:string; createdAt?:string; comments?:Array<{id:number;body:string;createdAt?:string;status?:string;userId?:number;parentId?:number|null;likes?:number;liked?:boolean;user?:{id?:number;displayName:string;avatar:string}}> ; media?:Array<{id:number;type:string;url:string|null;thumbnailUrl:string|null;status:string}>; user?:{id?:number;displayName:string;avatar:string} };
const dreamTags = (value:ApiDream["tags"]):string[] => Array.isArray(value) ? value.filter((item):item is string => typeof item === "string") : (()=>{try{const parsed=JSON.parse(value||"[]");return Array.isArray(parsed)?parsed.filter((item):item is string=>typeof item === "string"):[]}catch{return []}})();
const toPost = (dream:ApiDream):Post => ({id:dream.id,title:dream.title,mood:dream.mood,text:dream.rawText,user:dream.user?.displayName||"望月者_莫言",userId:dream.user?.id,avatar:dream.user?.avatar||DEFAULT_AVATAR,likes:dream.likes||0,saves:dream.saves||0,tags:dreamTags(dream.tags),image:dream.media?.find(x=>x.type==="image"&&x.status==="ready"&&x.url)?.url||dream.imageUrl||images[0],createdAt:dream.createdAt,media:dream.media,comments:(dream.comments||[]).filter(x=>x.status!=="deleted").map(x=>({id:x.id,body:x.body,createdAt:x.createdAt,userId:x.userId,parentId:x.parentId,likes:x.likes,liked:x.liked,user:x.user}))});
const commentBody=(comment:CommentItem)=>typeof comment==="string"?comment:comment.body;
const commentTime=(comment:CommentItem)=>{if(typeof comment==="string"||!comment.createdAt)return "历史";const age=Date.now()-new Date(comment.createdAt.replace(" ","T")+"Z").getTime();if(age<60*60*1000)return "刚刚";return `${Math.floor(age/(60*60*1000))}小时前`;};
const dreamTime=(createdAt?:string)=>{if(!createdAt)return "刚刚";const normalized=createdAt.includes("T")?createdAt:createdAt.replace(" ","T")+"Z";const age=Math.max(0,Date.now()-new Date(normalized).getTime());if(age<60*1000)return "刚刚";if(age<60*60*1000)return `${Math.floor(age/(60*1000))}分钟前`;if(age<24*60*60*1000)return `${Math.floor(age/(60*60*1000))}小时前`;if(age<30*24*60*60*1000)return `${Math.floor(age/(24*60*60*1000))}天前`;return new Date(normalized).toLocaleDateString("zh-CN",{month:"numeric",day:"numeric"});};

const images = [
  "https://images.unsplash.com/photo-1518837695005-2083093ee35b?w=900&h=560&fit=crop&auto=format",
  "https://images.unsplash.com/photo-1419242902214-272b3f66ee7a?w=900&h=560&fit=crop&auto=format",
  "https://images.unsplash.com/photo-1447752875215-b2761acb3c5d?w=900&h=560&fit=crop&auto=format",
];
const MATCH_AVATARS = [
  "https://images.unsplash.com/photo-1504593811423-6dd665756598?w=320&h=320&fit=crop&crop=faces&auto=format&q=88",
  "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=320&h=320&fit=crop&crop=faces&auto=format&q=88",
];

export default function Home(){
  const [tab,setTab]=useState<Tab>("community"); const [theme,setTheme]=useState(false); const [posts,setPosts]=useState<Post[]>([]);
  const [liked,setLiked]=useState<number[]>([]); const [saved,setSaved]=useState<number[]>([]); const [detail,setDetail]=useState<Post|null>(null); const [quickPost,setQuickPost]=useState<Post|null>(null); const [menu,setMenu]=useState<number|null>(null);
  const [toast,setToast]=useState(""); const [match,setMatch]=useState<"idle"|"analyzing"|"result">("idle"); const [matchedId,setMatchedId]=useState<number|null>(null); const [matchedUserId,setMatchedUserId]=useState<number|null>(null); const [response,setResponse]=useState(false); const [comment,setComment]=useState("");
  const [analysisId,setAnalysisId]=useState(1); const [analysisRun,setAnalysisRun]=useState(false); const [analysisSaved,setAnalysisSaved]=useState(false); const [analysisFeedback,setAnalysisFeedback]=useState("");
  const [createStep,setCreateStep]=useState(0); const [published,setPublished]=useState(false); const [chat,setChat]=useState(false); const [profileUserId,setProfileUserId]=useState<number|null>(null); const [profileUnlocked,setProfileUnlocked]=useState(false); const [profilePanel,setProfilePanel]=useState(""); const [feedSort,setFeedSort]=useState<"latest"|"popular">("latest"); const [feedPage,setFeedPage]=useState(1); const [feedHasMore,setFeedHasMore]=useState(true); const [feedLoading,setFeedLoading]=useState(true);
  const notify=(msg:string)=>{setToast(msg); window.setTimeout(()=>setToast(""),1800)};
  useEffect(()=>{const handleCommentProfile=(event:globalThis.MouseEvent)=>{const target=event.target as HTMLElement|null;const meta=target?.closest(".comment-meta");if(!meta||!detail)return;const name=meta.querySelector("strong")?.textContent?.trim();const item=detail.comments.find(comment=>typeof comment!=="string"&&comment.user?.displayName===name);const id=typeof item!=="string"?item?.user?.id:undefined;if(id){setDetail(null);setProfileUserId(id);setProfileUnlocked(false)}};document.addEventListener("click",handleCommentProfile);return()=>document.removeEventListener("click",handleCommentProfile)},[detail]);
  useEffect(()=>{void (async()=>{try{await fetch("/api/bootstrap",{method:"POST"});const response=await fetch("/api/dreams?page=1&pageSize=5&sort=latest");if(!response.ok)throw new Error("dream feed failed");const data=await response.json() as {dreams:ApiDream[];hasMore:boolean};const loaded=(data.dreams||[]).map(toPost);setPosts(loaded);setLiked((data.dreams||[]).filter(x=>x.liked).map(x=>x.id));setSaved((data.dreams||[]).filter(x=>x.saved).map(x=>x.id));setFeedHasMore(Boolean(data.hasMore));}catch{notify("暂时无法连接数据库，请稍后重试")}finally{setFeedLoading(false)}})()},[]);
  const refreshFeed=async(sortOverride: "latest"|"popular"=feedSort)=>{setFeedLoading(true);try{const response=await fetch(`/api/dreams?page=1&pageSize=5&sort=${sortOverride}`);const data=await response.json() as {dreams:ApiDream[];hasMore:boolean};setPosts((data.dreams||[]).map(toPost));setFeedPage(1);setFeedHasMore(Boolean(data.hasMore));}finally{setFeedLoading(false)}};
  const loadMore=async()=>{if(!feedHasMore||feedLoading)return;setFeedLoading(true);try{const next=feedPage+1;const response=await fetch(`/api/dreams?page=${next}&pageSize=5&sort=${feedSort}`);const data=await response.json() as {dreams:ApiDream[];hasMore:boolean};setPosts(v=>[...v,...(data.dreams||[]).map(toPost)]);setFeedPage(next);setFeedHasMore(Boolean(data.hasMore));}finally{setFeedLoading(false)}};
  const goCreate=()=>{setTab("create");setCreateStep(0);setPublished(false)};
  const toggle=async(kind:"like"|"save",id:number)=>{try{const response=await fetch(`/api/dreams/${id}/interactions`,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({kind})});const data=await response.json() as {active:boolean};const active=data.active;if(kind==="like")setLiked(v=>active?[...new Set([...v,id])]:v.filter(x=>x!==id));else{setSaved(v=>active?[...new Set([...v,id])]:v.filter(x=>x!==id));notify(active?"已保存到我的收藏":"已取消收藏")}setPosts(v=>v.map(p=>p.id===id?{...p,[kind==="like"?"likes":"saves"]:Math.max(0,p[kind==="like"?"likes":"saves"]+(active?1:-1))}:p));}catch{notify("保存失败，请稍后再试")}};
  const addComment=async()=>{if(!detail||!comment.trim())return;try{const createdAt=new Date().toISOString();const response=await fetch(`/api/dreams/${detail.id}/comments`,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({body:comment})});const data=await response.json() as {comment?:{id:number;userId:number}};const item={id:data.comment?.id,body:comment,createdAt,userId:1,parentId:null,likes:0,liked:false,user:{displayName:"望月者_莫言",avatar:DEFAULT_AVATAR}};setPosts(v=>v.map(p=>p.id===detail.id?{...p,comments:[item,...p.comments]}:p));setDetail({...detail,comments:[item,...detail.comments]});setComment("");notify("评论已发布")}catch{notify("评论保存失败")}};
  const startMatch=async()=>{setMatch("analyzing");try{const response=await fetch("/api/matches",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({dreamId:1})});const data=await response.json() as {match?:{id:number;userAId:number;userBId:number}};if(data.match?.id){setMatchedId(data.match.id);setMatchedUserId(data.match.userAId===1?data.match.userBId:data.match.userAId)}}catch{notify("匹配失败，请稍后再试")}window.setTimeout(()=>setMatch("result"),1200)};
  const createDreamDraft=async(payload:{title:string;rawText:string;expandedText:string;mood:string;tags:string[];visualStyle:string})=>{const response=await fetch("/api/dreams",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({title:payload.title||deriveDreamTitle(payload.rawText,payload.tags),rawText:payload.rawText,expandedText:payload.expandedText||undefined,mood:payload.mood,tags:payload.tags,visibility:"private",includeMedia:false})});if(!response.ok)throw new Error("draft failed");const data=await response.json() as {dream:ApiDream};const jobResponse=await fetch("/api/media-jobs",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({dreamId:data.dream.id,kind:"image",style:payload.visualStyle})});if(!jobResponse.ok)throw new Error("image job failed");const jobData=await jobResponse.json() as {job:{id:number}};return {dreamId:data.dream.id,jobId:jobData.job.id};};
  const publishDream=async(payload:{dreamId:number;title:string;rawText:string;expandedText:string;mood:string;tags:string[];visibility:"public"|"private";visualStyle:string})=>{try{const response=await fetch(`/api/dreams/${payload.dreamId}`,{method:"PATCH",headers:{"content-type":"application/json"},body:JSON.stringify({title:payload.title||deriveDreamTitle(payload.rawText,payload.tags),visibility:payload.visibility,status:payload.visibility==="public"?"published":"draft"})});if(!response.ok)throw new Error("publish failed");const data=await response.json() as {dream:ApiDream};const mediaResponse=await fetch(`/api/dreams/${payload.dreamId}/media`);const mediaData=await mediaResponse.json() as {media?:ApiDream["media"]};setPosts(v=>[toPost({...data.dream,media:mediaData.media}),...v]);setPublished(true);notify(payload.visibility==="public"?"梦境已发布":"梦境已保存")}catch{notify("梦境保存失败")}};
  const sendQuickReply=async(post:Post,text:string)=>{try{const createdAt=new Date().toISOString();const response=await fetch(`/api/dreams/${post.id}/comments`,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({body:text})});const data=await response.json() as {comment?:{id:number;userId:number}};const item={id:data.comment?.id,body:text,createdAt,userId:1,user:{displayName:"望月者_莫言",avatar:DEFAULT_AVATAR}};setPosts(v=>v.map(p=>p.id===post.id?{...p,comments:[item,...p.comments]}:p));setDetail(v=>v?.id===post.id?{...v,comments:[item,...v.comments]}:v);notify("快捷回应已保存")}catch{notify("快捷回应保存失败")}};
  const sendMatchResponse=async(body:string)=>{if(!matchedId){notify("匹配信息还没准备好");return}try{const response=await fetch(`/api/matches/${matchedId}/opening`,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({body})});const data=await response.json() as {reused?:boolean;error?:string};if(!response.ok)throw new Error(data.error||"opening failed");setMatch("idle");setChat(true);notify(data.reused?"已进入已有对话":"梦境回应已发送")}catch{notify("回应发送失败，请稍后再试")}};
  const deleteComment=async(dreamId:number,commentId:number)=>{try{const response=await fetch(`/api/dreams/${dreamId}/comments/${commentId}`,{method:"DELETE"});if(!response.ok){notify("只能删除自己发布的评论");return;}const remove=(p:Post)=>p.id===dreamId?{...p,comments:p.comments.filter(c=>typeof c==="string"||c.id!==commentId)}:p;setPosts(v=>v.map(remove));setDetail(v=>v&&v.id===dreamId?remove(v):v);notify("评论已删除")}catch{notify("删除失败，请稍后再试")}};
  const openProfileFromSurface=(event:React.MouseEvent<HTMLElement>)=>{const target=event.target as HTMLElement;if(target.closest("button"))return;const author=target.closest(".author");if(author){const article=author.closest(".post");const index=article?Array.from(document.querySelectorAll(".post")).indexOf(article):-1;const id=index>=0?posts[index]?.userId:undefined;if(id){setProfileUserId(id);setProfileUnlocked(false);return}}const detailAuthor=target.closest(".detail-author");if(detailAuthor&&detail?.userId){setDetail(null);setProfileUserId(detail.userId);setProfileUnlocked(false)}};
  return <main className={`dreampass ${theme?"day":""}`}><div className="stars"/><section className="app-phone" onClick={openProfileFromSurface}><div className="status"><span>9:41</span><span>▮▮ ◔ ▰</span></div>
    {tab==="community"&&<Community posts={posts} liked={liked} saved={saved} loading={feedLoading} hasMore={feedHasMore} sort={feedSort} onSort={next=>{setFeedSort(next);window.setTimeout(()=>void refreshFeed(next),0)}} onRefresh={()=>void refreshFeed()} onLoadMore={loadMore} onLike={id=>toggle("like",id)} onSave={id=>toggle("save",id)} onOpen={setDetail} onOpenUser={id=>{setProfileUserId(id);setProfileUnlocked(false)}} onQuick={setQuickPost} menu={menu} setMenu={setMenu} onCreate={goCreate} onMatch={startMatch} onTheme={()=>setTheme(!theme)} notify={notify}/>}
    {tab==="analysis"&&<AnalysisLiveV2 notify={notify}/>}
    {tab==="create"&&<Create step={createStep} setStep={setCreateStep} published={published} onCreateDraft={createDreamDraft} onPublish={publishDream} onBack={()=>setTab("community")}/>}
    {tab==="messages"&&<MessagesV2 onChat={()=>setChat(true)} onOpenUser={id=>{setProfileUserId(id);setProfileUnlocked(false)}} notify={notify}/>}
    {tab==="profile"&&<ProfileLiveV2 onOpen={setDetail} notify={notify}/>}
    <Nav active={tab} onChange={next=>next==="create"?goCreate():setTab(next)}/>
    {detail&&<DetailV3 post={detail} liked={liked.includes(detail.id)} saved={saved.includes(detail.id)} onClose={()=>setDetail(null)} onLike={()=>toggle("like",detail.id)} onSave={()=>toggle("save",detail.id)} comment={comment} setComment={setComment} addComment={addComment} onDeleteComment={deleteComment} onMatch={startMatch} onOpenUser={id=>{if(id){setDetail(null);setProfileUserId(id);setProfileUnlocked(false)}}} notify={notify}/>} {response&&detail&&<ResponseSheet post={detail} onClose={()=>setResponse(false)} notify={notify}/>}
    {quickPost&&<QuickReply post={quickPost} onClose={()=>setQuickPost(null)} onSend={sendQuickReply} notify={notify}/>}
    {match!=="idle"&&<MatchV2 stage={match} onClose={()=>setMatch("idle")} onOpen={()=>{setMatch("idle");setDetail(posts[3])}} onRespond={sendMatchResponse}/>}
    {chat&&<ChatV2 matchId={matchedId} receiverId={matchedUserId} onClose={()=>setChat(false)} onOpenProfile={(id,unlocked)=>{setProfileUserId(id);setProfileUnlocked(unlocked)}} notify={notify}/>} {profileUserId&&<UserProfileV2 userId={profileUserId} deepUnlocked={profileUnlocked} onClose={()=>setProfileUserId(null)} onOpenDream={(dream,user)=>{setProfileUserId(null);setDetail(toPost({...dream,user}))}} notify={notify}/>} {toast&&<div className="toast">{toast}</div>}
  </section><aside className="design-caption"><span>DREAMPASS / LOCAL PROTOTYPE</span><h1>梦渡</h1><p>完整用户历程 Demo<br/>互动状态 · 梦境匹配 · 内容回流</p><div><b>5 MODULES</b><small>社区　解梦　新建　消息　我的</small></div></aside></main>;
}

function Nav({active,onChange}:{active:Tab;onChange:(t:Tab)=>void}){const items:[Tab,string,string][]=[["community","✦","社区"],["analysis","◌","解梦"],["create","＋","新建"],["messages","⌁","消息"],["profile","◉","我的"]];return <nav className="nav">{items.map(([id,icon,label])=><button key={id} className={`${active===id?"active":""} ${id==="create"?"nav-create":""}`} onClick={()=>onChange(id)}><span>{icon}</span><small>{label}</small></button>)}</nav>}
function Header({title,action,onAction}:{title:string;action?:string;onAction?:()=>void}){return <header className="app-header"><div className="logo"><span>◌</span></div><div className="header-title">{title}</div><button className="header-action" onClick={onAction}>{action||"☼"}</button></header>}

function Community({posts,liked,saved,loading,hasMore,sort,onSort,onRefresh,onLoadMore,onLike,onSave,onOpen,onQuick,menu,setMenu,onCreate,onMatch,onTheme,notify}:{posts:Post[];liked:number[];saved:number[];loading:boolean;hasMore:boolean;sort:"latest"|"popular";onSort:(sort:"latest"|"popular")=>void;onRefresh:()=>void;onLoadMore:()=>void;onLike:(id:number)=>void;onSave:(id:number)=>void;onOpen:(p:Post)=>void;onQuick:(p:Post)=>void;menu:number|null;setMenu:(id:number|null)=>void;onCreate:()=>void;onMatch:()=>void;onTheme:()=>void;notify:(s:string)=>void}){return <div className="screen community-screen"><Header title="" action="◒" onAction={onTheme}/><div className="community-top"><div className="avatars"><i><Avatar value={MATCH_AVATARS[0]} /></i><i><Avatar value={MATCH_AVATARS[1]} /></i><i>正在寻找相似梦境</i></div><h1>去遇见<br/><em>和你做过相似梦的人</em></h1><button onClick={onMatch}>查看梦境匹配 <span>→</span></button></div><div className="feed-tabs"><button className={sort==="latest"?"active":""} onClick={()=>onSort("latest")}>最新梦境</button><button className={sort==="popular"?"active":""} onClick={()=>onSort("popular")}>热门梦境</button><button className="filter" onClick={onRefresh}>↻</button></div>{loading&&posts.length===0?<div className="feed-state">正在加载梦境…</div>:posts.length===0?<div className="feed-state">还没有公开梦境，去记录第一个梦吧。</div>:<><div className="feed">{posts.map(p=><article className="post" key={p.id}><div className="post-image" onClick={()=>onOpen(p)} style={{backgroundImage:`linear-gradient(0deg,#0a0618e8,transparent 55%),url(${p.image})`}}><span>{p.mood}</span>{p.ai&&<b>AI视频</b>}<h2>{p.title}</h2></div><p onClick={()=>onOpen(p)}>{p.text}</p><div className="tags">{p.tags.map(t=><span key={t}># {t}</span>)}</div><div className="post-actions"><button onClick={()=>onLike(p.id)} className={liked.includes(p.id)?"on":""}><span className="action-icon heart-icon">♥</span><small>{p.likes}</small></button><button onClick={()=>onSave(p.id)} className={saved.includes(p.id)?"on":""}><span className="action-icon bookmark-icon"/><small>{p.saves}</small></button><button onClick={()=>onQuick(p)}><span className="action-icon quick-icon"/><small>快捷回应</small></button><button onClick={()=>onOpen(p)}><span className="action-icon comment-icon"/><small>评论</small></button><button className="more" onClick={()=>setMenu(menu===p.id?null:p.id)}>•••</button></div>{menu===p.id&&<div className="post-menu"><button onClick={()=>{notify("链接已复制");setMenu(null)}}>分享梦境</button><button onClick={()=>{notify("已标记为不感兴趣");setMenu(null)}}>不感兴趣</button><button onClick={()=>{void fetch("/api/reports",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({dreamId:p.id,reason:"社区内容举报"})});notify("举报已提交");setMenu(null)}}>举报</button><button onClick={()=>{notify("已屏蔽该用户");setMenu(null)}}>屏蔽用户</button></div>}<div className="author"><i><Avatar value={p.avatar} /></i><span>{p.user}<small> · {dreamTime(p.createdAt)}</small></span><button onClick={onCreate}>我也梦见过</button></div></article>)}</div>{hasMore&&<button className="secondary feed-more" onClick={onLoadMore}>{loading?"正在加载…":"加载更多"}</button>}</>}</div>}

function Detail({post,liked,saved,onClose,onLike,onSave,response,setResponse,comment,setComment,addComment,onMatch,notify}:{post:Post;liked:boolean;saved:boolean;onClose:()=>void;onLike:()=>void;onSave:()=>void;response:boolean;setResponse:(v:boolean)=>void;comment:string;setComment:(v:string)=>void;addComment:()=>void;onMatch:()=>void;notify:(s:string)=>void}){return <div className="detail-overlay"><div className="detail-page"><header><button onClick={onClose}>←</button><b>梦境详情</b><button onClick={()=>notify("更多操作已打开")}>•••</button></header><div className="detail-scroll"><div className="detail-image" style={{backgroundImage:`linear-gradient(0deg,#080517aa,transparent 60%),url(${post.image})`}}><span>{post.mood}</span><h1>{post.title}</h1></div><div className="detail-author"><i><Avatar value={post.avatar} /></i><span><b>{post.user}</b><small>刚刚发布 · AI 辅助创作</small></span><button onClick={onMatch}>查看匹配</button></div><p className="detail-text">{post.text} 远处的光线像水一样在书架间流动，我知道那里一定藏着一个答案，却始终没有勇气推开最后那扇门。</p><div className="tags">{post.tags.map(t=><span key={t}># {t}</span>)}</div><div className="detail-actions"><button onClick={onLike} className={liked?"on":""}><span className="detail-icon heart-icon">♥</span> 喜欢</button><button onClick={onSave} className={saved?"on":""}><span className="detail-icon bookmark-icon"/> 收藏</button><button onClick={()=>setResponse(true)}><span className="detail-icon">⌁</span> 回应</button><button onClick={()=>notify("链接已复制")}><span className="detail-icon">↗</span> 分享</button></div><div className="comments"><b>梦境回应 · {post.comments.length}</b>{post.comments.map((c,i)=><p key={`${c}-${i}`}><i>{i?"林":"南"}</i><span>{c}<small>刚刚 · ♡</small></span></p>)}<div className="comment-box"><input value={comment} onChange={e=>setComment(e.target.value)} placeholder="写下你的回应……" onKeyDown={e=>e.key==="Enter"&&addComment()}/><button onClick={addComment}>发送</button></div></div><button className="similar-button" onClick={onMatch}>✦ 查看与你相似的梦境　→</button></div>{response&&<div className="response-sheet"><div className="sheet-card"><button className="sheet-close" onClick={()=>setResponse(false)}>×</button><b>回应这个梦</b><p>选择一句话，开始一段关于梦的交流</p>{["我也梦见过类似的地方","你的结局和我的很不一样","这个梦让我想起了……","你醒来后是什么感觉？"].map(s=><button key={s} onClick={()=>{setResponse(false);void fetch(`/api/dreams/${post.id}/comments`,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({body:s})});notify("梦境回应已发送")}}>{s}<span>→</span></button>)}<input placeholder="写下自定义回应……"/></div></div>}</div></div>}

function QuickReply({post,onClose,onSend,notify}:{post:Post;onClose:()=>void;onSend:(post:Post,text:string)=>Promise<void>;notify:(s:string)=>void}){const [text,setText]=useState("");const send=async(value=text)=>{if(!value.trim())return;await onSend(post,value.trim());onClose()};return <div className="quick-overlay"><div className="quick-card"><button className="sheet-close" onClick={onClose}>×</button><span>快捷回应 · {post.title}</span><h3>选择一句话，回应这个梦</h3><div className="quick-options">{["我也梦见过类似的地方","你的结局和我的很不一样","这个梦让我想起了……","你醒来后是什么感觉？"].map(s=><button key={s} onClick={()=>void send(s)}>{s}<b>→</b></button>)}</div><div className="quick-input"><input value={text} onChange={e=>setText(e.target.value)} placeholder="写下自定义回应……"/><button onClick={()=>void send()}>发送</button></div></div></div>}

function Match({stage,onClose,onOpen,onRespond}:{stage:"analyzing"|"result";onClose:()=>void;onOpen:()=>void;onRespond:()=>void}){return <div className="match-overlay"><div className="match-modal"><button onClick={onClose}>×</button>{stage==="analyzing"?<><span>✦ 正在寻找</span><div className="match-loader">◌</div><h2>正在寻找与你梦境相似的人</h2><p>分析场景　·　情绪　·　结局</p></>:<><span>✦ 梦境匹配成功</span><div className="match-orbit"><i>你</i><b>86%</b><i>南</i></div><h2>你们都在梦里<br/><em>寻找一扇门</em></h2><p>相同元素：图书馆 · 门 · 夜晚 · 寻找<br/>不同结局：你打开 / TA 离开</p><button className="secondary" onClick={onOpen}>查看 TA 的梦</button><button className="ai-button" onClick={onRespond}>发送梦境回应　→</button></>}</div></div>}

function Analysis({selected,setSelected,running,setRunning,saved,setSaved,feedback,setFeedback,notify}:{selected:number;setSelected:(n:number)=>void;running:boolean;setRunning:(v:boolean)=>void;saved:boolean;setSaved:(v:boolean)=>void;feedback:string;setFeedback:(v:string)=>void;notify:(s:string)=>void}){const dreams=["失落的图书馆","星河中的旧家","没有出口的车站"];return <div className="screen analysis-screen"><Header title="解梦档案" action="历史"/><p className="disclaimer">选择你过去生成或保存过的梦境，开始一次新的解读</p><div className="dream-selector-label">我的历史梦境</div><div className="dream-selector">{dreams.map((d,i)=><button key={d} onClick={()=>{setSelected(i+1);setRunning(false)}} className={selected===i+1?"selected":""}>{d}<small>{i+3} 天前 · 已生成</small></button>)}</div>{!running?<><button className="ai-button analyze-start" onClick={()=>{setRunning(true);window.setTimeout(()=>setRunning(false),1100)}}>✦ 开始解读「{dreams[selected-1]}」　→</button><div className="analysis-metrics"><div><b>47</b><small>个<br/>记录梦境</small></div><div><b>平静</b><small>本月<br/>情绪</small></div><div><b>8</b><small>个<br/>重复符号</small></div></div><div className="panel"><div className="panel-title"><b>近 30 天情绪走势</b><span>8月　今天</span></div><div className="line-chart"><i/><i/><i/><i/><i/><i/><i/><i/><i/></div></div><div className="panel"><div className="panel-title"><b>常见符号</b><span>全部 →</span></div><div className="symbols">{[["🚪","门","12"],["🌊","水","9"],["📚","书","7"],["🏠","家","6"],["🌙","夜晚","5"],["🪞","镜子","4"]].map(s=><div key={s[1]}><b>{s[0]}</b><span>{s[1]} <small>× {s[2]}</small></span></div>)}</div></div><div className="weekly"><span>✦ 本周梦境小结</span><h3>这周你的梦境更偏向<br/><em>「寻找与失落」</em></h3><p>多次出现门和房间意象，可能与近期某种期待有关。</p></div></>:<div className="analysis-loading"><div>◌</div><b>正在阅读你的梦境</b><span>识别梦境意象　·　分析情绪变化　·　整理现实关联</span></div>}<div className="analysis-report"><b>最近解读：{dreams[selected-1]}</b><p>这可能是一场关于选择、寻找和面对未知的梦。门与车站反复出现，也许对应着近期某个尚未完成的决定。</p><div className="feedback"><span>这个解读对你有帮助吗？</span>{["很准确","有一点像","不太符合"].map(x=><button key={x} className={feedback===x?"on":""} onClick={()=>{setFeedback(x);notify("感谢你的反馈")}}>{x}</button>)}</div><button className={saved?"saved-report":"secondary"} onClick={()=>{setSaved(!saved);notify(saved?"已取消保存":"已保存到解梦记录")}}>{saved?"✓ 已保存到解梦记录":"保存到解梦记录"}</button></div></div>}

function Create({
  step,
  setStep,
  published,
  onCreateDraft,
  onPublish,
  onBack,
}: {
  step: number;
  setStep: (n: number) => void;
  published: boolean;
  onCreateDraft: (payload: { title: string; rawText: string; expandedText: string; mood: string; tags: string[]; visualStyle: string }) => Promise<{ dreamId: number; jobId: number }>;
  onPublish: (payload: { dreamId: number; title: string; rawText: string; expandedText: string; mood: string; tags: string[]; visibility: "public" | "private"; visualStyle: string }) => Promise<void>;
  onBack: () => void;
}) {
  const [title, setTitle] = useState("");
  const [rawText, setRawText] = useState("我在一座没有尽头的图书馆里奔跑，远处有一扇门。");
  const [expandedText, setExpandedText] = useState("");
  const [mood, setMood] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");
  const [formError, setFormError] = useState("");
  const [expanding, setExpanding] = useState(false);
  const [visualStyle, setVisualStyle] = useState("超现实主义");
  const [publishing, setPublishing] = useState(false);
  const [dreamId, setDreamId] = useState<number | null>(null);
  const [jobId, setJobId] = useState<number | null>(null);
  const [generationStatus, setGenerationStatus] = useState<"idle" | "processing" | "ready" | "failed" | "rejected">("idle");
  const [generatedImage, setGeneratedImage] = useState("");
  const [imageAccepted, setImageAccepted] = useState(false);

  const addTag = (value = tagInput) => {
    setTags(normalizeDreamTags([...tags, value]));
    setTagInput("");
    setFormError("");
  };
  const validate = () => {
    const error = validateDreamMetadata(mood, tags);
    setFormError(error);
    return !error;
  };
  const expand = async (style = "梦境文学") => {
    if (!validate()) return;
    setExpanding(true);
    try {
      const response = await fetch("/api/expand", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text: rawText, style }),
      });
      const data = await response.json() as { expandedText?: string };
      setExpandedText(data.expandedText || rawText);
      setStep(1);
    } finally {
      setExpanding(false);
    }
  };

  useEffect(() => {
    if (!jobId) return;
    let active = true;
    const poll = async () => {
      try {
        const response = await fetch(`/api/media-jobs/${jobId}`);
        const data = await response.json() as { job?: { status: string; resultUrl?: string | null } };
        if (!active || !data.job) return;
        const status = data.job.status as typeof generationStatus;
        setGenerationStatus(status);
        if (status === "ready" && data.job.resultUrl) {
          setGeneratedImage(data.job.resultUrl);
          return;
        }
        if (status === "processing" || status === "queued") {
          window.setTimeout(() => void poll(), 1500);
        }
      } catch {
        if (active) setGenerationStatus("failed");
      }
    };
    void poll();
    return () => { active = false; };
  }, [jobId]);

  const startImageGeneration = async (style = visualStyle) => {
    if (!validate() || publishing) return;
    setVisualStyle(style);
    setGenerationStatus("processing");
    setGeneratedImage("");
    setImageAccepted(false);
    setStep(3);
    try {
      const result = dreamId
        ? await (async () => {
            const response = await fetch("/api/media-jobs", {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({ dreamId, kind: "image", style }),
            });
            if (!response.ok) throw new Error("image job failed");
            const data = await response.json() as { job: { id: number } };
            return { dreamId, jobId: data.job.id };
          })()
        : await onCreateDraft({
            title: title.trim() || deriveDreamTitle(rawText, tags),
            rawText,
            expandedText,
            mood,
            tags,
            visualStyle: style,
          });
      setDreamId(result.dreamId);
      setJobId(result.jobId);
    } catch {
      setGenerationStatus("failed");
    }
  };

  const acceptImage = async () => {
    if (!jobId || generationStatus !== "ready") return;
    const response = await fetch(`/api/media-jobs/${jobId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "accept" }),
    });
    if (response.ok) setImageAccepted(true);
  };
  const rejectImage = async () => {
    if (jobId) {
      await fetch(`/api/media-jobs/${jobId}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "reject" }),
      });
    }
    setImageAccepted(false);
    setGenerationStatus("rejected");
  };
  const publish = async (visibility: "public" | "private") => {
    if (!validate() || publishing || !dreamId) return;
    setPublishing(true);
    try {
      await onPublish({
        dreamId,
        title: title.trim() || deriveDreamTitle(rawText, tags),
        rawText,
        expandedText,
        mood,
        tags,
        visibility,
        visualStyle,
      });
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="screen create-screen">
      <Header title="记录梦境" action="×" onAction={onBack} />
      {published ? (
        <div className="published-state">
          <div>✦</div>
          <h1>梦境已发布</h1>
          <p>你的梦已经进入梦渡的星河</p>
          <button className="ai-button" onClick={onBack}>去社区查看　→</button>
          <button className="secondary" onClick={() => setStep(0)}>继续记录</button>
        </div>
      ) : (
        <>
          <div className="create-heading">
            <span>0{step + 1} / 04</span>
            <h1>{step === 0 ? "从梦开始的地方写起" : step === 1 ? "AI 已扩写完成" : step === 2 ? "选择视觉风格" : "梦境生成中"}</h1>
            <p>{step === 0 ? "先记下梦，再选一个最接近的情绪和标签。" : step === 1 ? "这是你的梦境扩写，可以继续编辑。" : step === 2 ? "选择一种方式，让梦被看见。" : "AI 正在把梦境具象化。"}</p>
          </div>

          {step === 0 && (
            <div className="writing">
              <input className="dream-title-input" value={title} onChange={e => setTitle(e.target.value)} placeholder="给这个梦起个标题（可选）" />
              <textarea value={rawText} onChange={e => setRawText(e.target.value)} />
              <div className="dream-meta-form">
                <label>醒来时的情绪 <small>必填</small></label>
                <div className="mood-options">
                  {DREAM_MOODS.map(item => <button type="button" key={item} className={mood === item ? "selected" : ""} onClick={() => { setMood(item); setFormError(""); }}>{item}</button>)}
                </div>
                <label>梦境标签 <small>至少 1 个，最多 5 个</small></label>
                <div className="tag-input-row">
                  <input value={tagInput} onChange={event => setTagInput(event.target.value)} onKeyDown={event => { if (event.key === "Enter") { event.preventDefault(); addTag(); } }} placeholder="例如：图书馆、寻找" />
                  <button type="button" onClick={() => addTag()}>添加</button>
                </div>
                <div className="selected-tags">{tags.map(tag => <button type="button" key={tag} onClick={() => setTags(tags.filter(item => item !== tag))}># {tag} ×</button>)}</div>
                <div className="tag-suggestions">{DREAM_TAG_SUGGESTIONS.filter(item => !tags.includes(item)).slice(0, 6).map(item => <button type="button" key={item} onClick={() => addTag(item)}>+ {item}</button>)}</div>
                {formError && <p className="form-error">{formError}</p>}
              </div>
              <div className="ai-prompts">{["更诗意", "补充细节", "电影旁白", "短篇故事"].map(x => <button key={x} onClick={() => void expand(x)}>{x}</button>)}</div>
              <button className="ai-button" onClick={() => void expand()} disabled={expanding}>✦ {expanding ? "正在扩写…" : "AI 扩写"} <span>→</span></button>
              <button className="skip" onClick={() => { if (validate()) setStep(2); }}>先跳过，直接保存</button>
            </div>
          )}

          {step === 1 && (
            <div className="expand-card">
              <span>AI 已扩写完成</span><p>{expandedText}</p>
              <button className="ai-button" onClick={() => setStep(2)}>使用这个版本　→</button>
              <button className="secondary" onClick={() => { setExpandedText(""); setStep(0); }}>保留我的原文</button>
            </div>
          )}

          {step === 2 && (
            <div className="style-choice">
              <span>选择视觉风格</span>
              {["超现实主义", "水彩插画", "胶卷暗调", "数字光绘"].map((style, i) => (
                <button key={style} className={visualStyle === style ? "selected" : ""} onClick={() => setVisualStyle(style)}>
                  <i style={{ backgroundImage: `url(${images[i % 3]})` }} /><b>{style}</b><small>选择此风格</small>
                </button>
              ))}
              <button className="ai-button" onClick={() => void startImageGeneration(visualStyle)}>立即生成图像 <span>→</span></button>
            </div>
          )}

          {step === 3 && (
            <div className="generating">
              {(generationStatus === "processing" || generationStatus === "idle") && <div className="analysis-loading"><div>◌</div><b>正在生成你的梦境视觉</b><span>根据梦境内容与「{visualStyle}」风格生成中</span></div>}
              {generationStatus === "failed" && <><div className="feed-state"><p>图片生成失败，请重新尝试。</p></div><button className="ai-button" onClick={() => void startImageGeneration(visualStyle)}>重新生成 <span>→</span></button></>}
              {generationStatus === "ready" && generatedImage && (
                <>
                  <div className="generated-image" style={{ backgroundImage: `url(${generatedImage})` }}><span>✦ MiniMax 生成</span></div>
                  <p>这张图片根据你的梦境内容生成。</p>
                  {!imageAccepted ? (
                    <>
                      <button className="ai-button" onClick={() => void acceptImage()}>使用这张图 <span>→</span></button>
                      <button className="secondary" onClick={() => void startImageGeneration(visualStyle)}>重新生成</button>
                      <button className="skip" onClick={() => void rejectImage()}>不使用图片</button>
                    </>
                  ) : <p className="disclaimer">已选择这张梦境视觉</p>}
                </>
              )}
              {generationStatus === "rejected" && <p className="disclaimer">将以纯文字梦境继续</p>}
              {(imageAccepted || generationStatus === "rejected") && (
                <>
                  <button className="secondary" onClick={() => void publish("private")} disabled={publishing}>私密保存</button>
                  <button className="ai-button" onClick={() => void publish("public")} disabled={publishing}>发布梦境 <span>→</span></button>
                </>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
function AnalysisLive({notify}:{notify:(s:string)=>void}){const [dreams,setDreams]=useState<ApiDream[]>([]);const [selected,setSelected]=useState(1);const [report,setReport]=useState<{summary:string;analysis?:{emotions?:string[];keywords?:string[]}}|null>(null);const [running,setRunning]=useState(false);const [feedback,setFeedback]=useState("");useEffect(()=>{void (async()=>{const response=await fetch("/api/dreams?mine=true&pageSize=20");const data=await response.json() as {dreams:ApiDream[]};setDreams(data.dreams||[]);const savedResponse=await fetch("/api/interpretations");const savedData=await savedResponse.json() as {interpretations:Array<{dreamId:number;summary:string;analysis?:{emotions?:string[];keywords?:string[]}}>};const latest=savedData.interpretations?.[0];if(latest)setReport(latest)})()},[]);const selectedDream=dreams.find(x=>x.id===selected)||dreams[0];const analyze=async()=>{if(!selectedDream)return;setSelected(selectedDream.id);setRunning(true);try{const response=await fetch("/api/interpretations",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({dreamId:selectedDream.id})});const data=await response.json() as {interpretation?:{summary:string;analysis?:{emotions?:string[];keywords?:string[]}}};if(data.interpretation)setReport(data.interpretation);notify("解梦报告已保存")}finally{setRunning(false)}};return <div className="screen analysis-screen"><Header title="解梦档案" action="历史"/><p className="disclaimer">选择你过去生成或保存过的梦境，开始一次新的解读</p><div className="dream-selector-label">我的历史梦境</div><div className="dream-selector">{(dreams.length?dreams:[{id:1,title:"失落的图书馆"},{id:2,title:"星河中的旧家"},{id:5,title:"没有出口的车站"}] as ApiDream[]).slice(0,5).map(d=><button key={d.id} onClick={()=>setSelected(d.id)} className={selected===d.id?"selected":""}>{d.title}<small>历史梦境 · 已保存</small></button>)}</div><button className="ai-button analyze-start" onClick={()=>void analyze()} disabled={running}>{running?"正在阅读你的梦境…":`✦ 开始解读「${selectedDream?.title||"失落的图书馆"}」　→`}</button>{!running&&<><div className="analysis-metrics"><div><b>{dreams.length||5}</b><small>个<br/>记录梦境</small></div><div><b>平静</b><small>本月<br/>情绪</small></div><div><b>{report?.analysis?.keywords?.length||8}</b><small>个<br/>重复符号</small></div></div><div className="panel"><div className="panel-title"><b>近 30 天情绪走势</b><span>8月　今天</span></div><div className="line-chart"><i/><i/><i/><i/><i/><i/><i/><i/><i/></div></div><div className="analysis-report"><b>最近解读：{selectedDream?.title||"失落的图书馆"}</b><p>{report?.summary||"点击开始解读，生成你的第一份梦境报告。"}</p><div className="feedback"><span>这个解读对你有帮助吗？</span>{["很准确","有一点像","不太符合"].map(x=><button key={x} className={feedback===x?"on":""} onClick={()=>{setFeedback(x);notify("感谢你的反馈")}}>{x}</button>)}</div><button className="saved-report">✓ 解读记录已同步</button></div></>}</div>}
function MessagesLive({onChat,notify}:{onChat:()=>void;notify:(s:string)=>void}){const [notifications,setNotifications]=useState<Array<{id:number;kind:string;title:string;body:string;createdAt:string}>>([]);const [loading,setLoading]=useState(true);useEffect(()=>{void (async()=>{try{const response=await fetch("/api/messages");const data=await response.json() as {notifications:Array<{id:number;kind:string;title:string;body:string;createdAt:string}>};setNotifications(data.notifications||[])}finally{setLoading(false)}})()},[]);const fallback=[{id:0,kind:"match",title:"梦境匹配成功",body:"你和「南方来信」的梦境有 86% 相似",createdAt:"刚刚"},{id:0,kind:"save",title:"多人收藏了你的梦境",body:"「星河中的旧家」等 12 人收藏了这条梦境",createdAt:"20 分钟前"},{id:0,kind:"reply",title:"多人回应了你的梦",body:"「林间漫步」等 3 人回应了你的梦境",createdAt:"1 小时前"}];const rows=notifications.length?notifications:fallback;return <div className="screen messages-screen"><Header title="消息" action="设置" onAction={()=>notify("通知设置已打开")}/><div className="message-tabs"><button className="active">全部 <b>{rows.length}</b></button><button>匹配</button><button>互动</button><button>私信</button></div>{loading?<div className="feed-state">正在加载消息…</div>:rows.map((m,i)=><button className={`message ${i===0?"unread":""}`} key={`${m.id}-${i}`} onClick={m.kind==="match"?onChat:()=>notify("这条互动已标记为已读")}><i className={`msg-avatar msg-${i%3}`}>{m.kind==="match"?"✦":m.kind==="save"?"♡":m.kind==="reply"?"⌁":"系统"}</i><div><b>{m.title}</b><p>{m.body}</p><small>{m.createdAt}</small></div><span>›</span></button>)}</div>}

function ProfileLive({posts,onOpen,notify}:{posts:Post[];onOpen:(p:Post)=>void;notify:(s:string)=>void}){const [mine,setMine]=useState<ApiDream[]>([]);const [savedItems,setSavedItems]=useState<Array<{dream:ApiDream}>>([]);const [panel,setPanel]=useState("");useEffect(()=>{void (async()=>{const [mineResponse,savedResponse]=await Promise.all([fetch("/api/dreams?mine=true&pageSize=50"),fetch("/api/me/interactions?kind=save")]);const mineData=await mineResponse.json() as {dreams:ApiDream[]};const savedData=await savedResponse.json() as {items:Array<{dream:ApiDream}>};setMine(mineData.dreams||[]);setSavedItems(savedData.items||[])})()},[]);const savedPosts=savedItems.map(x=>toPost(x.dream));return <div className="screen profile-screen"><Header title="我的" action="⚙" onAction={()=>setPanel("设置")}/><div className="profile-hero"><div className="profile-avatar"><Avatar /></div><h1>望月者_莫言</h1><p>固定体验账号 · 数据已同步</p><div><span><b>{mine.length}</b><small>梦境</small></span><span><b>{savedPosts.length}</b><small>收藏</small></span><span><b>{mine.reduce((sum,x)=>sum+(x.likes||0),0)}</b><small>遇见</small></span></div></div><div className="profile-cards"><button onClick={()=>setPanel("我的梦境")}><b>☾</b><span>我的梦境<small>{mine.length} 条记录</small></span><i>→</i></button><button onClick={()=>setPanel("我的收藏")}><b>⌑</b><span>我的收藏<small>{savedPosts.length} 条梦境</small></span><i>→</i></button><button onClick={()=>setPanel("匹配偏好")}><b>◌</b><span>匹配偏好<small>寻找相似的灵魂</small></span><i>→</i></button></div><div className="profile-timeline"><div className="panel-title"><b>梦境时间线</b><span>已从数据库同步</span></div>{mine.length?mine.slice(0,4).map(d=><article key={d.id} onClick={()=>onOpen(toPost(d))}><span>记录</span><div><b>{d.title}</b><small>{d.mood} · {d.status==="published"?"已公开":"草稿"}</small></div></article>):<div className="feed-state">还没有自己的梦境记录</div>}</div>{panel&&<div className="profile-sheet"><button onClick={()=>setPanel("")}>×</button><b>{panel}</b>{panel==="我的收藏"?(savedPosts.length?savedPosts.map(p=><p key={p.id} onClick={()=>onOpen(p)}>⌑　{p.title}</p>):<p>收藏的梦境会出现在这里</p>):panel==="设置"?<><p>默认可见范围　<span>仅自己</span></p><p>允许梦境匹配　<span>已开启</span></p><p>数据状态　<span>已同步</span></p></>:<><p>公开梦境　{mine.filter(x=>x.status==="published").length} 条</p><p>草稿　{mine.filter(x=>x.status!=="published").length} 条</p></>}</div>}</div>}


function ResponseSheet({post,onClose,notify}:{post:Post;onClose:()=>void;notify:(s:string)=>void}){return <div className="response-sheet"><div className="sheet-card"><button className="sheet-close" onClick={onClose}>×</button><b>回应这个梦</b><p>选择一句话，开始一段关于梦的交流</p>{["我也梦见过类似的地方","你的结局和我的很不一样","这个梦让我想起了……","你醒来后是什么感觉？"].map(s=><button key={s} onClick={()=>{void fetch(`/api/dreams/${post.id}/comments`,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({body:s})});onClose();notify("梦境回应已发送")}}>{s}<span>→</span></button>)}</div></div>}
function DetailV2({post,liked,saved,onClose,onLike,onSave,comment,setComment,addComment,onDeleteComment,onMatch,notify}:{post:Post;liked:boolean;saved:boolean;onClose:()=>void;onLike:()=>void;onSave:()=>void;comment:string;setComment:(v:string)=>void;addComment:()=>void;onDeleteComment:(dreamId:number,commentId:number)=>Promise<void>;onMatch:()=>void;notify:(s:string)=>void}){const [items,setItems]=useState<CommentItem[]>(post.comments);const [replyTo,setReplyTo]=useState<number|null>(null);const [replyText,setReplyText]=useState("");useEffect(()=>setItems(post.comments),[post]);const toggleCommentLike=async(id:number)=>{const response=await fetch(`/api/comments/${id}/interactions`,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({kind:"like"})});if(!response.ok)return;const data=await response.json() as {active:boolean};setItems(v=>v.map(c=>typeof c==="string"||c.id!==id?c:{...c,liked:data.active,likes:Math.max(0,(c.likes||0)+(data.active?1:-1))}))};const sendReply=async()=>{if(!replyTo||!replyText.trim())return;const response=await fetch(`/api/dreams/${post.id}/comments`,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({body:replyText,parentId:replyTo})});if(response.ok){const data=await response.json() as {comment:{id:number;userId:number;parentId:number;createdAt:string}};setItems(v=>[...v,{...data.comment,body:replyText,user:{displayName:"望月者_莫言",avatar:"莫"},likes:0,liked:false}]);setReplyText("");setReplyTo(null);notify("回复已发布")}};const top=items.filter(c=>typeof c==="string"||!c.parentId);const children=(id:number)=>items.filter(c=>typeof c!=="string"&&c.parentId===id);const renderComment=(c:CommentItem, nested=false)=>{const id=typeof c!=="string"?c.id:undefined;const author=typeof c!=="string"?c.user:undefined;const canDelete=typeof c!=="string"&&c.userId===1&&Boolean(id);return <div className={`comment-row ${nested?"nested":""}`} key={`${commentBody(c)}-${id||"legacy"}`}><i><Avatar value={author?.avatar} /></i><div className="comment-main"><div className="comment-meta"><strong>{author?.displayName||"梦渡用户"}</strong><small>{commentTime(c)}</small></div><div className="comment-content">{commentBody(c)}</div><div className="comment-tools">{id?<button onClick={()=>void toggleCommentLike(id)} className={typeof c!=="string"&&c.liked?"on":""}>♥ {typeof c!=="string"?c.likes||0:0}</button>:null}{id?<button onClick={()=>{setReplyTo(id);setReplyText("")}}>回复</button>:null}{canDelete?<button onClick={()=>window.confirm("确认删除这条评论吗？删除后不可恢复")&&void onDeleteComment(post.id,id!)}>删除</button>:null}</div>{id&&replyTo===id?<div className="reply-box"><input value={replyText} onChange={e=>setReplyText(e.target.value)} placeholder={`回复 ${author?.displayName||"用户"}……`} onKeyDown={e=>e.key==="Enter"&&void sendReply()}/><button onClick={()=>void sendReply()}>发送</button></div>:null}{id&&children(id).map(reply=>renderComment(reply,true))}</div></div>};return <div className="detail-overlay"><div className="detail-page"><header><button onClick={onClose}>←</button><b>梦境详情</b><button onClick={()=>notify("更多操作已打开")}>•••</button></header><div className="detail-scroll"><div className="detail-image" style={{backgroundImage:`linear-gradient(0deg,#080517aa,transparent 60%),url(${post.image})`}}><span>{post.mood}</span><h1>{post.title}</h1></div><div className="detail-author"><i><Avatar value={post.avatar} /></i><span><b>{post.user}</b><small>历史梦境 · AI 辅助创作</small></span><button onClick={onMatch}>查看匹配</button></div><p className="detail-text">{post.text}</p><div className="tags">{post.tags.map(t=><span key={t}># {t}</span>)}</div><div className="detail-actions"><button onClick={onLike} className={liked?"on":""}><span className="detail-icon heart-icon">♥</span> 喜欢</button><button onClick={onSave} className={saved?"on":""}><span className="detail-icon bookmark-icon"/> 收藏</button><button onClick={()=>setReplyTo(null)}><span className="detail-icon">⌁</span> 回应</button><button onClick={()=>notify("链接已复制")}><span className="detail-icon">↗</span> 分享</button></div><div className="comments"><b>梦境回应 · {items.length}</b>{top.map(c=>renderComment(c))}<div className="comment-box"><input value={comment} onChange={e=>setComment(e.target.value)} placeholder="写下你的回应……" onKeyDown={e=>e.key==="Enter"&&addComment()}/><button onClick={addComment}>发送</button></div></div><button className="similar-button" onClick={onMatch}>✦ 查看与你相似的梦境　→</button></div></div></div>}
function DetailV3({post,liked,saved,onClose,onLike,onSave,comment,setComment,addComment,onDeleteComment,onMatch,notify}:{post:Post;liked:boolean;saved:boolean;onClose:()=>void;onLike:()=>void;onSave:()=>void;comment:string;setComment:(v:string)=>void;addComment:()=>void;onDeleteComment:(dreamId:number,commentId:number)=>Promise<void>;onMatch:()=>void;notify:(s:string)=>void}){const [items,setItems]=useState<CommentItem[]>(post.comments);const [replyTo,setReplyTo]=useState<number|null>(null);const [replyText,setReplyText]=useState("");useEffect(()=>setItems(post.comments),[post]);const toggleLike=async(id:number)=>{const response=await fetch(`/api/comments/${id}/interactions`,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({kind:"like"})});if(response.ok){const data=await response.json() as {active:boolean};setItems(v=>v.map(c=>typeof c==="string"||c.id!==id?c:{...c,liked:data.active,likes:Math.max(0,(c.likes||0)+(data.active?1:-1))}))}};const reply=async()=>{if(!replyTo||!replyText.trim())return;const response=await fetch(`/api/dreams/${post.id}/comments`,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({body:replyText,parentId:replyTo})});if(response.ok){const data=await response.json() as {comment:{id:number;userId:number;parentId:number;createdAt:string}};setItems(v=>[...v,{...data.comment,body:replyText,userId:1,user:{displayName:"望月者_莫言",avatar:"莫"},likes:0,liked:false}]);setReplyText("");setReplyTo(null);notify("回复已发布")}};const render=(c:CommentItem, nested=false):any=>{const id=typeof c!=="string"?c.id:undefined;const u=typeof c!=="string"?c.user:undefined;const children=id?items.filter(x=>typeof x!=="string"&&x.parentId===id):[];return <div className={`comment-row ${nested?"nested":""}`} key={`${commentBody(c)}-${id||"legacy"}`}><i><Avatar value={u?.avatar} /></i><div className="comment-main"><div className="comment-meta"><strong>{u?.displayName||"梦渡用户"}</strong><small>{commentTime(c)}</small></div><div className="comment-content">{commentBody(c)}</div><div className="comment-tools">{id&&<button onClick={()=>void toggleLike(id)} className={typeof c!=="string"&&c.liked?"on":""}>♥ {typeof c!=="string"?c.likes||0:0}</button>}{id&&<button onClick={()=>setReplyTo(id)}>回复</button>}{typeof c!=="string"&&c.userId===1&&id&&<button onClick={()=>window.confirm("确认删除这条评论吗？删除后不可恢复")&&void onDeleteComment(post.id,id)}>删除</button>}</div>{replyTo===id&&<div className="reply-box"><input value={replyText} onChange={e=>setReplyText(e.target.value)} placeholder={`回复 ${u?.displayName||"用户"}……`} onKeyDown={e=>e.key==="Enter"&&void reply()}/><button onClick={()=>void reply()}>发送</button></div>}{children.map(x=>render(x,true))}</div></div>};const roots=items.filter(c=>typeof c==="string"||!c.parentId);const video=post.media?.find(m=>m.type==="video"&&m.status==="ready");return <div className="detail-overlay"><div className="detail-page"><header><button onClick={onClose}>←</button><b>梦境详情</b><button onClick={()=>notify("更多操作已打开")}>•••</button></header><div className="detail-scroll"><div className="detail-image" style={{backgroundImage:`linear-gradient(0deg,#080517aa,transparent 60%),url(${post.image})`}}><span>{post.mood}</span><h1>{post.title}</h1></div>{video&&<video className="media-video" controls playsInline poster={video.thumbnailUrl||post.image} src={video.url||undefined}/>}<div className="detail-author"><i><Avatar value={post.avatar} /></i><span><b>{post.user}</b><small>历史梦境 · AI 辅助创作</small></span><button onClick={onMatch}>查看匹配</button></div><p className="detail-text">{post.text}</p><div className="tags">{post.tags.map(t=><span key={t}># {t}</span>)}</div><div className="detail-actions"><button onClick={onLike} className={liked?"on":""}>♥ 喜欢</button><button onClick={onSave} className={saved?"on":""}>▱ 收藏</button><button onClick={()=>notify("请在评论区选择回复对象")}>⌁ 回应</button><button onClick={()=>notify("链接已复制")}>↗ 分享</button></div><div className="comments"><b>梦境回应 · {items.length}</b>{roots.map(c=>render(c))}<div className="comment-box"><input value={comment} onChange={e=>setComment(e.target.value)} placeholder="写下你的回应……" onKeyDown={e=>e.key==="Enter"&&addComment()}/><button onClick={addComment}>发送</button></div></div><button className="similar-button" onClick={onMatch}>✦ 查看与你相似的梦境　→</button></div></div></div>}
function ChatV2({matchId,receiverId,onClose,onOpenProfile,notify}:{matchId:number|null;receiverId:number|null;onClose:()=>void;onOpenProfile:(id:number,unlocked:boolean)=>void;notify:(s:string)=>void}){const [text,setText]=useState("");const [messages,setMessages]=useState<Array<{id:number;body:string;createdAt:string;senderId:number}>>([]);const [unlocked,setUnlocked]=useState(false);const [round,setRound]=useState(0);useEffect(()=>{void (async()=>{if(!matchId)return;const [messageResponse,matchResponse]=await Promise.all([fetch(`/api/messages?matchId=${matchId}`),fetch(`/api/matches/${matchId}`)]);const data=await messageResponse.json() as {messages:Array<{message:{id:number;body:string;createdAt:string;senderId:number}}>} ;const matchData=await matchResponse.json() as {unlocked?:boolean};const nextMessages=(data.messages||[]).map(x=>({...x.message})).reverse();setMessages(nextMessages);setUnlocked(Boolean(matchData.unlocked));})()},[matchId]);const send=async()=>{if(!text.trim()||!receiverId||!matchId)return;const response=await fetch("/api/messages",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({receiverId,matchId,body:text.trim()})});if(response.ok){const data=await response.json() as {message:{id:number;body:string;createdAt:string;senderId:number}};setMessages(v=>[...v,data.message]);setRound(v=>v+1);setText("");notify("消息已发送")}};const otherHasReplied=messages.some(message=>message.senderId!==1);const canView=unlocked||otherHasReplied;return <div className="chat-overlay"><div className="chat-page"><header><button onClick={onClose}>←</button><b>南方来信</b><button onClick={()=>canView&&receiverId?onOpenProfile(receiverId,true):notify("等待 TA 回复后解锁主页")}>•••</button></header><div className="chat-body"><div className="chat-match">✦ 你们的梦境相似度 86%</div>{messages.map(m=><div className={`bubble ${m.senderId===1?"me":"other"}`} key={m.id}>{m.body}</div>)}<div className="progressive-profile">{canView?<button onClick={()=>receiverId&&onOpenProfile(receiverId,true)}>✓ 已解锁：查看 TA 的其他梦</button>:<span>等待 TA 回复后解锁主页</span>}</div><div className="quick-replies">{["你醒来时是什么感觉？","你经常梦见这里吗？","如果重来一次呢？"].map(x=><button key={x} onClick={()=>setText(x)}>{x}</button>)}</div></div><div className="chat-input"><input value={text} onChange={e=>setText(e.target.value)} placeholder="写一条梦境回应……" onKeyDown={e=>e.key==="Enter"&&void send()}/><button onClick={()=>void send()}>发送</button></div></div></div>}
type NotificationRow={id:number;kind:string;title:string;body:string;createdAt:string;readAt?:string|null};
type NotificationDetailData={notification:NotificationRow;dream?:{id:number;title:string;imageUrl?:string|null}|null;actors:Array<{id:number;displayName:string;avatar:string;createdAt:string}>;replies:Array<{id:number;body:string;parentId?:number|null;createdAt:string;userId:number;displayName:string;avatar:string}>};
function MessagesV2({onChat,onOpenUser,notify}:{onChat:()=>void;onOpenUser:(id:number)=>void;notify:(s:string)=>void}){const [tab,setTab]=useState("all");const [rows,setRows]=useState<NotificationRow[]>([]);const [detail,setDetail]=useState<NotificationDetailData|null>(null);const [detailLoading,setDetailLoading]=useState(false);useEffect(()=>{void (async()=>{const response=await fetch("/api/messages");const data=await response.json() as {notifications:NotificationRow[]};setRows(data.notifications||[])})()},[]);const filtered=rows.filter(x=>tab==="all"||(tab==="match"&&x.kind==="match")||(tab==="interactive"&&["like","save","reply","comment_like","comment_reply"].includes(x.kind))||(tab==="private"&&x.kind==="message"));const fallback=rows.length?filtered:[{id:0,kind:"match",title:"梦境匹配成功",body:"你和「南方来信」的梦境有 86% 相似",createdAt:"刚刚"}];const openNotification=async(row:NotificationRow)=>{if(row.kind==="match"){onChat();return}if(!row.id){notify("这条互动暂时没有详情");return}setDetailLoading(true);try{const response=await fetch(`/api/notifications/${row.id}`);if(!response.ok)throw new Error("detail failed");const data=await response.json() as NotificationDetailData;setDetail(data);setRows(v=>v.map(x=>x.id===row.id?{...x,readAt:new Date().toISOString()}:x))}catch{notify("互动详情加载失败，请稍后再试")}finally{setDetailLoading(false)}};return <div className="screen messages-screen"><Header title="消息" action="设置" onAction={()=>notify("通知设置已打开")}/><div className="message-tabs">{[["all","全部"],["match","匹配"],["interactive","互动"],["private","私信"]].map(([id,label])=><button key={id} className={tab===id?"active":""} onClick={()=>setTab(id)}>{label}{id==="all"&&<b>{rows.filter(x=>!x.readAt).length||3}</b>}</button>)}</div>{fallback.length?fallback.map((m,i)=><button className={`message ${!m.readAt&&i===0?"unread":""}`} key={`${m.id}-${i}`} onClick={()=>void openNotification(m)}><i className={`msg-avatar msg-${i%3}`}>{m.kind==="match"?"✦":m.kind==="save"?"♡":m.kind==="reply"?"⌁":"系统"}</i><div><b>{m.title}</b><p>{m.body}</p><small>{commentTime({createdAt:m.createdAt,body:""})}</small></div><span>›</span></button>):<div className="feed-state">暂无消息</div>}{detailLoading&&<div className="notification-loading">正在加载互动详情…</div>}{detail&&<NotificationDetail detail={detail} onClose={()=>setDetail(null)} onOpenUser={onOpenUser}/>}</div>}
function NotificationDetail({detail,onClose,onOpenUser}:{detail:NotificationDetailData;onClose:()=>void;onOpenUser:(id:number)=>void}){const isSave=detail.notification.kind==="save"||detail.notification.kind==="like";return <div className="notification-overlay"><div className="notification-page"><header><button onClick={onClose}>←</button><b>{isSave?"收藏了你的梦境":"回应了你的梦"}</b><button>•••</button></header><div className="notification-scroll">{detail.dream&&<div className="notification-dream"><div style={{backgroundImage:`url(${detail.dream.imageUrl||images[0]})`}}/><b>{detail.dream.title}</b></div>}{isSave?<><h3>具体收藏者</h3><p className="notification-summary">{detail.actors.length?`${detail.actors.length} 位用户收藏了这条梦境`:"暂时还没有可展示的收藏者"}</p><div className="notification-actors">{detail.actors.map(actor=><button key={actor.id} onClick={()=>onOpenUser(actor.id)}><Avatar value={actor.avatar}/><span><b>{actor.displayName}</b><small>{commentTime({createdAt:actor.createdAt,body:""})}收藏了你的梦境</small></span><i>›</i></button>)}</div></>:<><h3>具体回应</h3><p className="notification-summary">{detail.replies.length?`${detail.replies.length} 条回应`:"暂时还没有可展示的回应"}</p><div className="notification-replies">{detail.replies.map(reply=><button key={reply.id} onClick={()=>onOpenUser(reply.userId)}><Avatar value={reply.avatar}/><span><b>{reply.displayName}<small>{commentTime({createdAt:reply.createdAt,body:""})}</small></b><em>{reply.body}</em></span><i>›</i></button>)}</div></>}</div></div></div>}
