import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:specmoa_zip_ui/services/job_api_client.dart';

Map<String, dynamic> fixture() => {
      'method': 'evidence-ranking-v1',
      'state': 'ranked',
      'relevantCount': 1,
      'offset': 0,
      'limit': 20,
      'synthetic': true,
      'notice': '가상 공고',
      'asOf': '2026-12-01T00:00:00Z',
      'items': [
        {
          'rank': 1,
          'score': 50,
          'jobId': 'a',
          'job': {
            'id': 'a',
            'companyName': '가상기업',
            'title': '모바일 개발',
            'occupation': 'mobile',
            'region': '서울',
            'employmentType': 'full_time',
            'experienceLevel': 'entry',
            'keywords': ['Flutter'],
            'closesAt': null,
            'status': 'open',
          }
        }
      ],
    };

JobApiClient client(Map<String, dynamic> data) => JobApiClient(
    client: MockClient(
        (_) async => http.Response.bytes(utf8.encode(jsonEncode(data)), 200)));

void main() {
  test('recommendation API sends filters, never an arbitrary user ID',
      () async {
    final api = JobApiClient(client: MockClient((request) async {
      expect(request.url.path, '/jobs/recommendations');
      expect(request.url.queryParameters,
          {'q': '앱 개발', 'occupation': 'mobile', 'offset': '0', 'limit': '20'});
      return http.Response.bytes(utf8.encode(jsonEncode(fixture())), 200);
    }));
    final page =
        await api.fetchRecommendations(query: ' 앱 개발 ', occupation: 'mobile');
    expect(page.recommendationState, 'ranked');
    expect(page.items.single.id, 'a');
    expect(page.total, 1);
  });

  test('empty evidence is a valid empty result, never a generic fallback',
      () async {
    for (final state in ['no_specs', 'no_evidence']) {
      final data = fixture()
        ..['state'] = state
        ..['items'] = []
        ..['relevantCount'] = 0;
      final page = await client(data).fetchRecommendations();
      expect(page.items, isEmpty);
      expect(page.recommendationState, state);
    }
  });

  test('reject incompatible methods, counts, ranks, identity and scores',
      () async {
    for (final change in <void Function(Map<String, dynamic>)>[
      (x) => x['method'] = 'unknown',
      (x) => x['relevantCount'] = -1,
      (x) => x['offset'] = 1,
      (x) => x['state'] = 'no_specs',
      (x) => (x['items'] as List).first['rank'] = 2,
      (x) => (x['items'] as List).first['jobId'] = 'wrong',
      (x) => (x['items'] as List).first['score'] = 101,
      (x) => (x['items'] as List).first['job']['status'] = 'closed',
    ]) {
      final data = fixture();
      change(data);
      await expectLater(
          client(data).fetchRecommendations(), throwsFormatException);
    }
  });

  test('older server without recommendation API produces an explicit error',
      () async {
    final api =
        JobApiClient(client: MockClient((_) async => http.Response('{}', 404)));
    await expectLater(
        api.fetchRecommendations(), throwsA(isA<JobApiException>()));
  });
}
