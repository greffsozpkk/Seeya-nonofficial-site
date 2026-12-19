const policy=require('../data/news-filter.json');
// Korean particles are valid suffixes; another word such as 씨야드 is not.
function groupMention(text){
  // Ignore the other group's name while retaining independent SeeYa mentions.
  for(const pattern of policy.otherGroupPatterns)text=text.replace(new RegExp(pattern,'gi'),' ');
  const suffix=policy.groupSuffixes.join('|');
  return new RegExp('(?:^|[^가-힣A-Za-z0-9_])씨야(?:(?:'+suffix+'))?(?=$|[^가-힣A-Za-z0-9_])').test(text)||/\bseeya\b/i.test(text);
}
function contextMention(text,term){
  // English context words must not match parts of names such as KIPOST.
  if(/^[A-Za-z][A-Za-z ]*$/.test(term))return new RegExp('(?:^|[^A-Za-z0-9_])'+term+'(?=$|[^A-Za-z0-9_])','i').test(text);
  return text.includes(term.toLowerCase());
}
function relevantNews(item,category){
  try{const url=new URL(item.link);if(policy.blockedArticleIds.includes(url.pathname.split('/').filter(Boolean).pop()))return false;}catch{return false;}
  const strip=value=>String(value||'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim();
  const title=strip(item.title),description=strip(item.description);
  const byline=new RegExp(category+'\\s*(?:'+policy.bylineRoles.join('|')+')','g');
  const headline=title.replace(byline,'');
  const text=(headline+' '+description.replace(byline,'')).toLowerCase();
  if(Object.entries(policy.excludedMemberTopics||{}).some(([member,topics])=>text.includes(member)&&topics.some(topic=>text.includes(topic.toLowerCase()))))return false;
  if(category==='씨야')return groupMention(headline)&&[...policy.artistContext.filter(t=>!['씨야','SeeYa'].includes(t)),...policy.groupContext].some(term=>contextMention(text,term));
  // A name appearing only in a reporter credit or RSS description is insufficient.
  if(!headline.includes(category)||new RegExp(category+'\\s*(?:'+policy.nonArtistRoles.join('|')+')(?!곡|작)').test(headline))return false;
  if(policy.entertainmentSources.includes(item.source)&&policy.entertainmentTopics.some(term=>headline.includes(term)))return true;
  return groupMention(text)||[...policy.artistContext.filter(t=>!['씨야','SeeYa'].includes(t)),...(policy.memberContext?.[category]||[])].some(term=>contextMention(text,term));
}
function filterNews(items,category){return (Array.isArray(items)?items:[]).filter(item=>relevantNews(item,category));}
module.exports={filterNews,relevantNews};
