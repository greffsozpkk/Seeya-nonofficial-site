import unittest
from unittest.mock import patch, MagicMock
from urllib.error import HTTPError
from update_news import collect, fetch

OLD={'updatedAt':'2026-09-08T00:00:00+00:00','김연지':[{'title':'씨야 김연지 기존 앨범 발매','link':'https://example.com/old','pubDate':'2026-09-08T00:00:00+00:00'}]}
def rss(title):
    return ('<rss><channel><item><title>'+title+'</title><link>https://example.com/new</link><pubDate>Wed, 09 Sep 2026 12:00:00 GMT</pubDate></item></channel></rss>').encode()

class UpdateTests(unittest.TestCase):
    def test_other_group_removed_from_new_results_and_cache(self):
        previous={'씨야':[
            {'title':'더 씨야 송민경·한서인, 블리스로 재결합','link':'https://example.com/other'},
            {'title':'씨야의 20주년 전국투어','link':'https://example.com/concert'}]}
        def fail(q):raise OSError('simulated outage')
        for fetcher in [fail,lambda q:rss('더 씨야, 새 앨범 발매')]:
            data,_=collect(previous,fetcher,'2026-11-27T01:00:00Z')
            self.assertEqual([x['link'] for x in data['씨야']],['https://example.com/concert'])
            self.assertEqual(data['categoryContentUpdatedAt']['씨야'],'2026-11-27T01:00:00Z')
    def test_similar_business_name_removed_from_cache_even_during_outage(self):
        previous={**OLD,'씨야':[
            {'title':'씨야드 카페, 블루리본 선정','link':'https://example.com/cafe'},
            {'title':'씨야의 20주년 전국투어','link':'https://example.com/concert'}]}
        def fail(q):raise OSError('simulated outage')
        for fetcher in [fail,lambda q:rss('씨야드 카페, 가수 공연 안내')]:
            data,_=collect(previous,fetcher,'2026-10-07T01:00:00Z')
            self.assertEqual([x['link'] for x in data['씨야']],['https://example.com/concert'])
            self.assertEqual(data['김연지'],OLD['김연지'])
    def test_name_only_query_and_cross_category_discovery(self):
        def fetch(q):
            return rss('씨야 남규리, 미발매 자작곡 공개') if q=='"남규리" when:7d' else b'<rss><channel/></rss>'
        data,_=collect({},fetch,'2026-10-05T01:00:00Z')
        self.assertEqual(len(data['남규리']),1)
        self.assertEqual(len(data['씨야']),1)
    def test_unchanged_check_does_not_relabel_content_as_new(self):
        first,_=collect({},lambda q:rss('씨야 김연지 신곡 발매'),'2026-10-04T01:00:00Z')
        second,_=collect(first,lambda q:rss('씨야 김연지 신곡 발매'),'2026-10-05T01:00:00Z')
        self.assertEqual(second['categoryContentUpdatedAt'],first['categoryContentUpdatedAt'])
        self.assertEqual(second['lastCheckedAt'],'2026-10-05T01:00:00Z')
        self.assertEqual(second['categoryStatus']['김연지']['status'],'unchanged')
    def test_empty_search_and_network_failure_have_different_status(self):
        empty,_=collect(OLD,lambda q:b'<rss><channel/></rss>','2026-10-05T01:00:00Z')
        def fail(q):raise OSError()
        failed,_=collect(OLD,fail,'2026-10-05T01:00:00Z')
        self.assertEqual(empty['categoryStatus']['김연지']['status'],'empty')
        self.assertEqual(failed['categoryStatus']['김연지']['status'],'error')
    def test_outage_retains_articles_and_timestamp(self):
        def fail(q): raise OSError('simulated outage')
        data,count=collect(OLD,fail,'2026-09-09T13:00:00+00:00')
        self.assertEqual(count,0)
        self.assertEqual(data['김연지'],OLD['김연지'])
        self.assertEqual(data['updatedAt'],OLD['updatedAt'])
    def test_empty_or_irrelevant_results_retain_cache(self):
        data,count=collect(OLD,lambda q:rss('김연지 대표 기업 투자'),'2026-09-09T13:00:00+00:00')
        self.assertEqual(count,0)
        self.assertEqual(data['김연지'],OLD['김연지'])
    @patch('update_news.time.sleep')
    @patch('update_news.urllib.request.urlopen')
    def test_retry_transient_only(self, request, sleep):
        ok=MagicMock()
        ok.__enter__.return_value.read.return_value=b'feed'
        request.side_effect=[HTTPError('url',429,'busy',{'Retry-After':'6'},None),TimeoutError(),ok]
        self.assertEqual(fetch('씨야'),b'feed')
        self.assertEqual([c.args[0] for c in sleep.call_args_list],[0.6,6,10])
        for status,headers in [(403,{}),(429,{'Retry-After':'3600'}),(503,{})]:
            request.reset_mock()
            request.side_effect=HTTPError('url',status,'unavailable',headers,None)
            with self.assertRaises(HTTPError):fetch('씨야')
            self.assertEqual(request.call_count,3 if status==503 else 1)
    def test_recover_concert_and_keep_distinct_articles(self):
        def fetch(q):
            return rss('김연지 단독 공연 은목서') if '숲세권' in q else b'<rss><channel/></rss>'
        old={'김연지':[dict(OLD['김연지'][0],title=f'김연지 공연 {i} 씨야',link=f'https://example.com/{i}') for i in range(25)]}
        data,_=collect(old,fetch)
        self.assertEqual(len(data['김연지']),20)
        self.assertEqual(data['김연지'][0]['title'],'김연지 단독 공연 은목서')
        self.assertEqual(data['categoryStatus']['김연지']['accepted'],1)
    def test_new_articles_merge_newest_first(self):
        data,count=collect(OLD,lambda q:rss('씨야 김연지 신곡 발매'),'2026-09-09T13:00:00+00:00')
        self.assertGreater(count,0)
        self.assertEqual(len(data['김연지']),2)
        self.assertEqual(data['김연지'][0]['link'],'https://example.com/new')
        self.assertEqual(data['categoryUpdatedAt']['김연지'],'2026-09-09T13:00:00+00:00')

if __name__=='__main__': unittest.main()
