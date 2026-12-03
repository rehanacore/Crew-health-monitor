
(function(){
  var pad=function(n){return String(n).padStart(2,'0')};
  var met=document.getElementById('met');
  function clock(){var d=new Date();if(met)met.textContent='D112 '+pad(d.getHours())+':'+pad(d.getMinutes())+':'+pad(d.getSeconds());}
  clock();setInterval(clock,1000);
  var c=document.getElementById('stars');
  if(!c||!c.getContext)return;
  var x=c.getContext('2d'),w=0,h=0,stars=[];
  var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  function size(){
    var dpr=Math.min(2,window.devicePixelRatio||1);
    w=window.innerWidth;h=window.innerHeight;
    c.width=w*dpr;c.height=h*dpr;x.setTransform(dpr,0,0,dpr,0,0);
    var n=Math.min(260,Math.round(w*h/9000));
    stars=[];
    for(var i=0;i<n;i++)stars.push({x:Math.random()*w,y:Math.random()*h,r:Math.random()*1.2+0.2,a:Math.random()*0.6+0.25,p:Math.random()*6.28,v:Math.random()*0.6+0.2});
  }
  function draw(t){
    x.clearRect(0,0,w,h);
    x.fillStyle='#cfe0ff';
    for(var i=0;i<stars.length;i++){
      var s=stars[i],tw=reduce?1:0.65+0.35*Math.sin(t/1000*s.v*2+s.p);
      x.globalAlpha=s.a*tw;x.beginPath();x.arc(s.x,s.y,s.r,0,6.283);x.fill();
    }
    x.globalAlpha=1;
    if(!reduce)requestAnimationFrame(draw);
  }
  size();draw(0);
  var rt;window.addEventListener('resize',function(){clearTimeout(rt);rt=setTimeout(function(){size();if(reduce)draw(0);},150);});
})();
