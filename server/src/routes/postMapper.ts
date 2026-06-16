export type PostRow = {
  id: string
  title: string
  slug: string
  excerpt: string
  content: string
  coverImage: string | null
  status: string
  publishedAt: string | null
  createdAt: string
  updatedAt: string
  categoryId: string | null
  categoryName: string | null
  categorySlug: string | null
  tagsJson: string | null
}

export const postSelectSql = `
  SELECT
    posts.id,
    posts.title,
    posts.slug,
    posts.excerpt,
    posts.content,
    posts.cover_image AS coverImage,
    posts.status,
    posts.published_at AS publishedAt,
    posts.created_at AS createdAt,
    posts.updated_at AS updatedAt,
    categories.id AS categoryId,
    categories.name AS categoryName,
    categories.slug AS categorySlug,
    (
      SELECT json_group_array(json_object('id', tags.id, 'name', tags.name, 'slug', tags.slug))
      FROM post_tags
      JOIN tags ON tags.id = post_tags.tag_id
      WHERE post_tags.post_id = posts.id
      ORDER BY tags.name
    ) AS tagsJson
  FROM posts
  LEFT JOIN categories ON categories.id = posts.category_id
`

export function mapPost(row: PostRow) {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    excerpt: row.excerpt,
    content: row.content,
    coverImage: row.coverImage,
    status: row.status,
    publishedAt: row.publishedAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    category: row.categoryId
      ? {
          id: row.categoryId,
          name: row.categoryName,
          slug: row.categorySlug,
        }
      : null,
    tags: row.tagsJson ? JSON.parse(row.tagsJson) : [],
  }
}
