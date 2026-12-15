import { test, expect } from '../../fixtures/api.fixture';
import { PostsApi, NewPost } from '../../api/posts/PostsApi';
import { getTestData } from '../../utils/envConfig';

/*
 * =====================================================================================================
 * API example — /posts on JSONPlaceholder (config apiBaseURL, or API_BASE_URL). No browser starts.
 * =====================================================================================================
 *
 * HOW TO RUN
 *   ENV=qa npx playwright test tests/api --project=chromium
 *
 * COVERAGE
 *   Read one record: status, content type, body shape and values
 *   Filter a list with a query parameter
 *   Create a record: 201 and the echoed payload with a new id
 *   Negative: an unknown id returns 404, not a server error
 */

type PostsTestData = {
  existingPost: { id: number; userId: number };
  missingPostId: number;
  userId: number;
  postsPerUser: number;
  newPost: NewPost;
};

const td = getTestData<PostsTestData>('api', 'postsApiTestData');
const TAGS = { tag: ['@api', '@regression'] };

test.describe('Posts API', () =>
{
  test('Get a post by id returns the expected record', TAGS, async ({ api }) =>
  {
    const posts = new PostsApi(api);

    await test.step('Status and content type', async () =>
    {
      const res = await posts.getPostResponse(td.existingPost.id);
      expect(res.status()).toBe(200);
      expect(res.headers()['content-type']).toContain('application/json');
    });

    await test.step('Body shape and values', async () =>
    {
      const post = await posts.getPost(td.existingPost.id);
      expect(post).toEqual(expect.objectContaining({
        id: td.existingPost.id,
        userId: td.existingPost.userId,
        title: expect.any(String),
        body: expect.any(String),
      }));
      expect(post.title.length).toBeGreaterThan(0);
    });
  });

  test('Filter posts by user', TAGS, async ({ api }) =>
  {
    const list = await new PostsApi(api).listByUser(td.userId);
    expect(list).toHaveLength(td.postsPerUser);
    expect(list.every(p => p.userId === td.userId)).toBe(true);
  });

  test('Create a post returns 201 and the new record', TAGS, async ({ api }) =>
  {
    const created = await new PostsApi(api).createPost(td.newPost);
    expect(created).toEqual(expect.objectContaining(td.newPost));
    expect(created.id).toEqual(expect.any(Number));
  });

  test('Unknown post id returns 404', TAGS, async ({ api }) =>
  {
    const res = await new PostsApi(api).getPostResponse(td.missingPostId);
    expect(res.status()).toBe(404);
  });
});
