export function createCombatFeedback(root=document.body) {
  const feed=document.createElement('div');feed.id='kill-feed';feed.className='kill-feed';feed.setAttribute('aria-live','polite');root.append(feed);
  const marker=document.createElement('div');marker.id='damage-direction';marker.className='damage-direction hidden';root.append(marker);
  function kill(text){const row=document.createElement('div');row.className='kill-feed-row';row.textContent=text;feed.prepend(row);while(feed.children.length>4)feed.lastElementChild.remove();setTimeout(()=>row.remove(),4200);}
  function damage(sourcePosition,playerPosition){const dx=sourcePosition.x-playerPosition.x,dz=sourcePosition.z-playerPosition.z;marker.style.setProperty('--damage-angle',(Math.atan2(dx,dz)*180/Math.PI)+'deg');marker.classList.remove('hidden');marker.classList.remove('pulse');void marker.offsetWidth;marker.classList.add('pulse');setTimeout(()=>marker.classList.add('hidden'),650);}
  return {kill,damage};
}
