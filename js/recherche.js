/* Pick & Scroll · Recherche de l'accueil */
{const q=document.getElementById("q"),tm=document.getElementById("team"),r=document.getElementById("hRest"),b=document.getElementById("hsr"),x=document.getElementById("hsrX"),m=document.getElementById("hsrMore"),sl=document.getElementById("slist"),st=document.getElementById("sTeam");
function sync(){const on=!!(q.value.trim()||tm.value);if(on&&scrollY>0)scrollTo(0,0);b.classList.toggle("on",on);r.hidden=on;x.hidden=!q.value;m.hidden=!(on||document.activeElement===q);if(!on){sl.innerHTML="";st.innerHTML=""}}
q.addEventListener("input",sync);tm.addEventListener("change",sync);q.addEventListener("focus",sync);
x.addEventListener("click",()=>{q.value="";tm.value="";sync();q.focus()});
sync()}
