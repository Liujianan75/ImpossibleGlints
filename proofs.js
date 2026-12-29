const Proofs=(()=>{
 const landmarks=[{"L":[186,275],"R":[361,276],"N":[275,365],"M":[275,462],"A":[94,373],"B":[450,373],"C":[274,596]},{"L":[200,301],"R":[355,299],"N":[280,409],"M":[282,494],"A":[95,390],"B":[456,390],"C":[279,597]},{"L":[195,309],"R":[359,311],"N":[278,404],"M":[278,493],"A":[109,404],"B":[444,404],"C":[276,611]},{"L":[205,306],"R":[367,306],"N":[287,407],"M":[290,488],"A":[108,398],"B":[461,398],"C":[289,599]},{"L":[172,282],"R":[364,282],"N":[269,398],"M":[268,490],"A":[80,380],"B":[456,380],"C":[270,598]}];
 function portrait(src,i){
 const c=document.createElement("canvas");c.width=540;c.height=720;
 const g=c.getContext("2d");g.imageSmoothingQuality="high";
 if(i===4)g.drawImage(src,0,0,540,720);
 else g.drawImage(src,543*(i%2)+1.5,724*(i>>1)+2,540,720,0,0,540,720);
 return c
 }
 return {portrait,landmarks}
})();

/* Demonstration only. All five are rendered by the same controls available in the editor. */
const Studies=(()=>{
const series=[
 {eyes:54,canthus:22,nose:-58,browLift:10,blush:53,contour:37,highlight:19,lipstick:26,lips:32},
 {browLift:40,canthus:22,eyes:26,smile:22,chin:-24,blush:48,lipstick:32,highlight:36},
 {eyes:34,canthus:26,lips:53,nose:-38,blush:48,contour:24,lipstick:41,lipstickColor:1},
 {canthus:32,browLift:30,nose:-27,smile:41,contour:49,highlight:20,lipstick:45},
 {eyes:38,canthus:38,nose:-44,lips:36,smile:19,contour:56,highlight:34,blush:29,lipstick:28}
];
return {make:i=>({values:{...series[i]},items:[]})}
})();
