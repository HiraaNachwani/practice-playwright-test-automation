import { test, expect } from '../../fixtures/api.fixture';
import td from '../../testdata/api/postsApiTestData.json';

/*
 * API example: the /posts endpoint of JSONPlaceholder, a public fake API (apiBaseURL, or API_BASE_URL).
 * No browser starts. Paths have no leading slash, so they resolve under apiBaseURL.
 * Run: npx playwright test tests/api --project=api-db
 */

type Post = { id: number; userId: number; title: string; body: string };

test.describe('Posts API', { tag: ['@api', '@regression'] }, () =>
{
  test('API-TC01 Getting a post by id returns that post as JSON', async ({ api }) =>
  {
    const res = await api.get(`posts/${td.existingPost.id}`);

    expect(res.status()).toBe(200);
    expect(res.headers()['content-type']).toContain('application/json');
    const post: Post = await res.json();
    expect(post).toMatchObject({ id: td.existingPost.id, userId: td.existingPost.userId });
    expect(post.title).not.toBe('');
  });

  test('API-TC02 Filtering posts by user returns only that user\'s posts', async ({ api }) =>
  {
    const res = await api.get('posts', { params: { userId: td.userId } });

    expect(res.status()).toBe(200);
    const posts: Post[] = await res.json();
    expect(posts).toHaveLength(td.postsPerUser);
    expect(posts.every(p => p.userId === td.userId)).toBe(true);
  });

  test('API-TC03 Creating a post returns the new post with an id', async ({ api }) =>
  {
    const res = await api.post('posts', { data: td.newPost });

    expect(res.status()).toBe(201);
    const created: Post = await res.json();
    expect(created).toMatchObject(td.newPost);
    expect(created.id).toEqual(expect.any(Number));
  });

  test('API-TC04 Asking for a post that does not exist returns 404', async ({ api }) =>
  {
    const res = await api.get(`posts/${td.missingPostId}`);

    expect(res.status()).toBe(404);
  });
});
