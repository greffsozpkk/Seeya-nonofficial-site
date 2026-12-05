'use strict';
// Apply the correction to the preview bundle; leave the deployed game untouched.
module.exports=function concertAdapter(source){
 if(!source.includes('module.exports=function specials({root,$,esc,getDraft,getSongs,getTarget,apply,announce})'))return source;
 const replacements=[
  [" const dialog=$('mcSpecial'),fields=$('mcSpecialFields');",` const dialog=$('mcSpecial'),fields=$('mcSpecialFields');
 function clearSpecialError(){$('mcSpecialError').textContent='';}
 dialog.addEventListener('close',clearSpecialError);
 fields.addEventListener('input',clearSpecialError);
 fields.addEventListener('change',clearSpecialError);`],
  ["if(b.dataset.video){selectedVideo=b.dataset.video;", "if(b.dataset.video){clearSpecialError();selectedVideo=b.dataset.video;"],
  ["}catch(e){$('mcSpecialError').textContent=e.message;announce(e.message);}","}catch(e){$('mcSpecialError').textContent=e.message;}"]
 ];
 for(const [before,after] of replacements){
  if(source.split(before).length!==2)throw Error('Concert preview correction no longer matches: '+before);
  source=source.replace(before,after);
 }
 return source;
};
