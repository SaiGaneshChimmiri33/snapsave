const input=document.querySelector("#media-url");
const button=document.querySelector("#check-link");
const message=document.querySelector("#form-message");
const resultPanel=document.querySelector("#result-panel");
const resultTitle=document.querySelector("#result-title");
const resultDescription=document.querySelector("#result-description");
const resultAction=document.querySelector("#result-action");
const resultNote=document.querySelector("#result-note");
const platforms=[
 {name:"Instagram",domains:["instagram.com","www.instagram.com"]},
 {name:"Facebook",domains:["facebook.com","www.facebook.com","fb.watch"]},
 {name:"YouTube",domains:["youtube.com","www.youtube.com","youtu.be","m.youtube.com"]},
 {name:"TikTok",domains:["tiktok.com","www.tiktok.com","vm.tiktok.com","vt.tiktok.com"]},
 {name:"Pinterest",domains:["pinterest.com","www.pinterest.com","pin.it"]},
 {name:"X",domains:["x.com","www.x.com","twitter.com","www.twitter.com"]}
];
let directMediaUrl="";
document.querySelector("#year").textContent=new Date().getFullYear();
function detectPlatform(url){
 const host=url.hostname.toLowerCase();
 return platforms.find(p=>p.domains.some(d=>host===d||host.endsWith("."+d)))||null;
}
function showResult(title,description,note,sourceUrl){
 resultTitle.textContent=title;
 resultDescription.textContent=description;
 resultNote.textContent=note;
 resultAction.hidden=!sourceUrl;
 if(sourceUrl)resultAction.href=sourceUrl;
 resultPanel.hidden=false;
}
async function downloadDirect(url){
 button.disabled=true;button.textContent="Preparing…";
 try{
  const response=await fetch(url.href,{mode:"cors",credentials:"omit"});
  if(!response.ok)throw new Error("The source returned HTTP "+response.status+".");
  const type=(response.headers.get("content-type")||"").toLowerCase();
  if(!(type.startsWith("video/")||type==="application/octet-stream"))throw new Error("The link did not return a video file.");
  const max=120*1024*1024;
  const length=Number(response.headers.get("content-length")||0);
  if(length>max)throw new Error("This file exceeds the 120 MB browser limit.");
  const blob=await response.blob();
  if(blob.size>max)throw new Error("This file exceeds the 120 MB browser limit.");
  const objectUrl=URL.createObjectURL(blob);
  const a=document.createElement("a");a.href=objectUrl;
  a.download=new URL(url.href).pathname.split("/").pop()||"snapsave-video";
  document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(objectUrl),60000);
  showResult("Your download is starting","Direct video file detected","Check your browser's downloads. Only download media you own or are permitted to save.",url.href);
 }catch(error){
  showResult("Direct download unavailable","The source did not allow browser access",error.message+" You can open the original source and use its permitted download option.",url.href);
 }finally{button.disabled=false;button.innerHTML='Download <span>↓</span>';}
}
button.addEventListener("click",async()=>{
 const raw=input.value.trim();resultPanel.hidden=true;
 if(!raw){message.textContent="Paste a media link to get started.";input.focus();return;}
 let url;try{url=new URL(raw);}catch{message.textContent="Please enter a valid full URL.";return;}
 if(!["http:","https:"].includes(url.protocol)){message.textContent="Only http:// and https:// links are supported.";return;}
 const platform=detectPlatform(url);
 const direct=/\.(mp4|webm|mov|m4v|ogv)(?:$|[?#])/i.test(url.href);
 message.textContent=platform?platform.name+" link detected.":direct?"Direct video file detected.":"Website link detected.";
 if(direct){await downloadDirect(url);return;}
 if(platform?.name==="Instagram"){
  showResult("Instagram link detected","Public Instagram post or Reel","Instagram does not provide an authorized public API for downloading arbitrary posts. SnapSave cannot scrape or bypass Instagram restrictions. Open the original post, and download only where Instagram provides an option or you have an authorized copy.",url.href);
 }else if(platform){
  showResult(platform.name+" link detected","Source integration not available yet","This platform needs an official or otherwise authorized media source before SnapSave can offer a download. We won't bypass access controls or platform restrictions.",url.href);
 }else{
  showResult("Link detected","This is not a supported media source","For now, SnapSave can attempt direct video-file links. Other sources need an authorized integration.",url.href);
 }
});
input.addEventListener("keydown",e=>{if(e.key==="Enter")button.click();});
