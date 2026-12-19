import json
import re
from pathlib import Path
from urllib.parse import urlparse

POLICY = json.loads((Path(__file__).resolve().parents[1] / 'src/data/news-filter.json').read_text(encoding='utf-8'))

def group_mention(text):
    # The SeeYa is a different group. Remove its name before looking for
    # a separate SeeYa mention, so genuine joint articles remain eligible.
    for pattern in POLICY['otherGroupPatterns']:
        text = re.sub(pattern, ' ', text, flags=re.I)
    suffix = '|'.join(re.escape(x) for x in POLICY['groupSuffixes'])
    return (re.search(r'(?:^|[^가-힣A-Za-z0-9_])씨야(?:(?:' + suffix + r'))?(?=$|[^가-힣A-Za-z0-9_])', text) is not None
            or re.search(r'(?<![A-Za-z0-9_])seeya(?![A-Za-z0-9_])', text, re.I) is not None)

def context_mention(text, term):
    # Match English context words, not publisher-name substrings such as KIPOST.
    if re.fullmatch(r'[A-Za-z][A-Za-z ]*', term):
        return re.search(r'(?<![A-Za-z0-9_])' + re.escape(term) + r'(?![A-Za-z0-9_])', text, re.I) is not None
    return term.lower() in text.lower()


def relevant_news(item, category):
    link = urlparse(item.get('link', ''))
    if not link.scheme or not link.netloc:
        return False
    if link.path.rstrip('/').split('/')[-1] in POLICY['blockedArticleIds']:
        return False
    def strip(value):
        return re.sub(r'\s+', ' ', re.sub(r'<[^>]*>', ' ', str(value or ''))).strip()
    byline = re.compile(re.escape(category) + r'\s*(?:' + '|'.join(POLICY['bylineRoles']) + ')')
    title = byline.sub('', strip(item.get('title')))
    description = byline.sub('', strip(item.get('description')))
    text = (title + ' ' + description).lower()
    for member, topics in POLICY.get('excludedMemberTopics', {}).items():
        if member in text and any(topic.lower() in text for topic in topics):
            return False
    context = [term for term in POLICY['artistContext'] if term not in ('씨야', 'SeeYa')]
    if category == '씨야':
        return group_mention(title) and any(context_mention(text, term) for term in context + POLICY['groupContext'])
    if category not in title or re.search(re.escape(category) + r'\s*(?:' + '|'.join(POLICY['nonArtistRoles']) + r')(?!곡|작)', title):
        return False
    if (item.get('source') in POLICY['entertainmentSources']
            and any(term in title for term in POLICY['entertainmentTopics'])):
        return True
    context += POLICY.get('memberContext', {}).get(category, [])
    return group_mention(text) or any(context_mention(text, term) for term in context)
