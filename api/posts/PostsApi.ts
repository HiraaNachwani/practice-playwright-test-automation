import { APIResponse } from '@playwright/test';
import { ApiClient } from '../ApiClient';

export type Post = { userId: number; id: number; title: string; body: string };
export type NewPost = Omit<Post, 'id'>;

/**
 * Endpoint class for /posts: paths and payloads live here, so specs read as business actions.
 * Example API: JSONPlaceholder (public fake REST API; writes are accepted but not stored).
 * Paths have no leading slash so they resolve under apiBaseURL.
 */
export class PostsApi
{
  constructor(private readonly api: ApiClient) {}

  getPost(id: number): Promise<Post>               { return this.api.getJson<Post>(`posts/${id}`); }
  getPostResponse(id: number): Promise<APIResponse> { return this.api.get(`posts/${id}`); }
  listByUser(userId: number): Promise<Post[]>       { return this.api.getJson<Post[]>('posts', { params: { userId } }); }
  createPost(post: NewPost): Promise<Post>          { return this.api.postJson<Post>('posts', { data: post }); }
}
