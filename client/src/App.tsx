import DOMPurify from 'dompurify'
import { marked } from 'marked'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import './App.css'

type Category = { id: string; name: string | null; slug: string | null }
type Tag = { id: string; name: string | null; slug: string | null }
type PostStatus = 'DRAFT' | 'PUBLISHED'

type Post = {
  id: string
  title: string
  slug: string
  excerpt: string
  content: string
  coverImage: string | null
  status: PostStatus
  publishedAt: string | null
  category: Category | null
  tags: Tag[]
}

type PostDraft = {
  id?: string
  title: string
  slug: string
  excerpt: string
  content: string
  coverImage: string
  categoryId: string
  tagIds: string[]
  status: PostStatus
}

type TocItem = { id: string; text: string; level: number }
type AdminView = 'list' | 'editor' | 'preview'

const emptyDraft: PostDraft = {
  title: '',
  slug: '',
  excerpt: '',
  content: '',
  coverImage: '',
  categoryId: '',
  tagIds: [],
  status: 'DRAFT',
}

function formatDate(value: string | null) {
  if (!value) return '未发布'

  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(new Date(value))
}

function createSlug(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function createTaxonomySlug(kind: 'categories' | 'tags', value: string) {
  const prefix = kind === 'categories' ? 'category' : 'tag'
  return createSlug(value) || `${prefix}-${Date.now()}`
}

function estimateReadingMinutes(value: string) {
  const plainText = value
    .replace(/```[\s\S]*?```/g, '')
    .replace(/`[^`]*`/g, '')
    .replace(/[#>*_[\]()-]/g, '')
    .trim()
  const chineseChars = plainText.match(/[\u4e00-\u9fff]/g)?.length ?? 0
  const latinWords = plainText.replace(/[\u4e00-\u9fff]/g, ' ').match(/\b\w+\b/g)?.length ?? 0
  return Math.max(1, Math.ceil((chineseChars + latinWords) / 450))
}

function setMetaDescription(value: string) {
  let element = document.querySelector('meta[name="description"]')
  if (!element) {
    element = document.createElement('meta')
    element.setAttribute('name', 'description')
    document.head.appendChild(element)
  }
  element.setAttribute('content', value)
}

function buildMarkdownHtml(value: string) {
  return DOMPurify.sanitize(marked.parse(value || '预览会显示在这里。') as string)
}

function buildArticleContent(value: string) {
  const html = buildMarkdownHtml(value)

  if (typeof DOMParser === 'undefined') {
    return { html, toc: [] as TocItem[] }
  }

  const document = new DOMParser().parseFromString(html, 'text/html')
  const toc: TocItem[] = []

  document.querySelectorAll('h2, h3').forEach((heading, index) => {
    const text = heading.textContent?.trim() ?? ''
    if (!text) return

    const id = createSlug(text) || `section-${index + 1}`
    heading.id = id
    toc.push({ id, text, level: heading.tagName === 'H2' ? 2 : 3 })
  })

  return { html: document.body.innerHTML, toc }
}

function HomePage() {
  const [posts, setPosts] = useState<Post[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    document.title = 'Blog'
    setMetaDescription('一个使用 React 和 Node.js 构建的个人博客。')

    async function loadPosts() {
      try {
        const response = await fetch('/api/posts')
        if (!response.ok) throw new Error('文章加载失败')
        const data = (await response.json()) as { posts: Post[] }
        setPosts(data.posts)
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : '文章加载失败')
      } finally {
        setIsLoading(false)
      }
    }

    loadPosts()
  }, [])

  return (
    <main className="shell">
      <header className="site-header">
        <a className="brand" href="/">Blog</a>
        <nav aria-label="主导航">
          <a href="#posts">文章</a>
          <a href="#about">关于</a>
          <a href="/admin">管理</a>
        </nav>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">React + Node.js</p>
          <h1>记录想法、项目和成长中的技术判断。</h1>
          <p>
            这是一个从全栈架构开始的个人博客。前端使用 React，后端使用 Express 和 SQLite，
            文章数据已经通过 API 从数据库读取。
          </p>
        </div>
        <aside className="status-panel" aria-label="项目状态">
          <span>当前阶段</span>
          <strong>后台管理升级</strong>
          <p>管理后台已经支持列表、筛选、新建和编辑流程。</p>
        </aside>
      </section>

      <section className="content-grid" id="posts">
        <div>
          <p className="section-label">Latest Posts</p>
          <h2>最新文章</h2>
        </div>

        <div className="post-list">
          {isLoading && <p className="muted">正在加载文章...</p>}
          {error && <p className="error">{error}</p>}
          {!isLoading &&
            !error &&
            posts.map((post) => (
              <article className="post-card" key={post.id}>
                {post.coverImage && <img src={post.coverImage} alt="" />}
                <div>
                  <p className="meta">
                    {post.category?.name ?? '未分类'} · {formatDate(post.publishedAt)}
                  </p>
                  <h3>{post.title}</h3>
                  <p>{post.excerpt}</p>
                  {post.tags.length > 0 && (
                    <div className="tag-list">
                      {post.tags.map((tag) => (
                        <span key={tag.id}>{tag.name}</span>
                      ))}
                    </div>
                  )}
                </div>
                <a href={`/posts/${post.slug}`} aria-label={`阅读 ${post.title}`}>阅读</a>
              </article>
            ))}
        </div>
      </section>

      <section className="about" id="about">
        <p className="section-label">About</p>
        <h2>一个可以继续长大的博客系统</h2>
        <p>
          当前版本已经打通首页展示、文章详情页、后端 API、SQLite 数据存储和管理后台。
          后续可以继续增加评论、RSS、全文搜索和部署流水线。
        </p>
      </section>
    </main>
  )
}

function AdminPage() {
  const [token, setToken] = useState(() => localStorage.getItem('adminToken') ?? '')
  const [password, setPassword] = useState('')
  const [posts, setPosts] = useState<Post[]>([])
  const [draft, setDraft] = useState<PostDraft>(emptyDraft)
  const [categories, setCategories] = useState<Category[]>([])
  const [tags, setTags] = useState<Tag[]>([])
  const [newCategoryName, setNewCategoryName] = useState('')
  const [newTagName, setNewTagName] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [isUploading, setIsUploading] = useState(false)
  const [view, setView] = useState<AdminView>('list')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'ALL' | PostStatus>('ALL')
  const [categoryFilter, setCategoryFilter] = useState('ALL')
  const [tagFilter, setTagFilter] = useState('ALL')
  const editorRef = useRef<HTMLTextAreaElement | null>(null)
  const isEditing = Boolean(draft.id)

  const filteredPosts = useMemo(() => {
    const keyword = search.trim().toLowerCase()

    return posts
      .filter((post) => {
        const matchesSearch =
          !keyword ||
          post.title.toLowerCase().includes(keyword) ||
          post.slug.toLowerCase().includes(keyword) ||
          post.excerpt.toLowerCase().includes(keyword)
        const matchesStatus = statusFilter === 'ALL' || post.status === statusFilter
        const matchesCategory =
          categoryFilter === 'ALL' ||
          (categoryFilter === 'NONE' ? !post.category : post.category?.id === categoryFilter)
        const matchesTag =
          tagFilter === 'ALL' || post.tags.some((tag) => tag.id === tagFilter)

        return matchesSearch && matchesStatus && matchesCategory && matchesTag
      })
      .sort((a, b) => a.title.localeCompare(b.title, 'zh-CN'))
  }, [categoryFilter, posts, search, statusFilter, tagFilter])

  const previewArticle = useMemo(() => buildArticleContent(draft.content), [draft.content])
  const publishedCount = posts.filter((post) => post.status === 'PUBLISHED').length
  const draftCount = posts.length - publishedCount

  async function requestAdmin(path: string, options: RequestInit = {}) {
    const headers = new Headers(options.headers)
    if (!(options.body instanceof FormData)) headers.set('Content-Type', 'application/json')
    headers.set('Authorization', `Bearer ${token}`)

    const response = await fetch(path, { ...options, headers })
    if (!response.ok) {
      const data = (await response.json().catch(() => null)) as { message?: string } | null
      throw new Error(data?.message ?? '请求失败')
    }

    if (response.status === 204) return null
    return response.json()
  }

  async function loadAdminPosts() {
    if (!token) return

    try {
      const data = (await requestAdmin('/api/admin/posts')) as { posts: Post[] }
      setPosts(data.posts)
      setError('')
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : '加载失败')
    }
  }

  async function loadTaxonomies() {
    try {
      const response = await fetch('/api/taxonomies')
      if (!response.ok) throw new Error('分类和标签加载失败')
      const data = (await response.json()) as { categories: Category[]; tags: Tag[] }
      setCategories(data.categories)
      setTags(data.tags)
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : '分类和标签加载失败')
    }
  }

  useEffect(() => {
    document.title = '博客管理 - Blog'
    setMetaDescription('管理博客文章、分类、标签和封面图。')
    loadAdminPosts()
  }, [token])

  useEffect(() => {
    loadTaxonomies()
  }, [])

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setMessage('')

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      })
      if (!response.ok) throw new Error('密码不正确')
      const data = (await response.json()) as { token: string }
      localStorage.setItem('adminToken', data.token)
      setToken(data.token)
      setPassword('')
      setMessage('已登录')
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : '登录失败')
    }
  }

  async function handleImageUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return

    setError('')
    setMessage('')
    setIsUploading(true)

    try {
      const formData = new FormData()
      formData.append('image', file)
      const data = (await requestAdmin('/api/admin/uploads', {
        method: 'POST',
        body: formData,
      })) as { url: string }

      setDraft((current) => ({ ...current, coverImage: data.url }))
      setMessage('封面图已上传')
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : '上传失败')
    } finally {
      setIsUploading(false)
      event.target.value = ''
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setMessage('')

    try {
      const path = isEditing ? `/api/admin/posts/${draft.id}` : '/api/admin/posts'
      const method = isEditing ? 'PUT' : 'POST'

      await requestAdmin(path, {
        method,
        body: JSON.stringify({
          title: draft.title,
          slug: draft.slug,
          excerpt: draft.excerpt,
          content: draft.content,
          coverImage: draft.coverImage || null,
          categoryId: draft.categoryId || null,
          tagIds: draft.tagIds,
          status: draft.status,
        }),
      })

      setDraft(emptyDraft)
      setView('list')
      setMessage(isEditing ? '文章已更新' : '文章已创建')
      await loadAdminPosts()
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : '保存失败')
    }
  }

  async function deletePost(id: string) {
    if (!window.confirm('确定删除这篇文章吗？')) return

    setError('')
    setMessage('')

    try {
      await requestAdmin(`/api/admin/posts/${id}`, { method: 'DELETE' })
      setDraft((current) => (current.id === id ? emptyDraft : current))
      setMessage('文章已删除')
      await loadAdminPosts()
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : '删除失败')
    }
  }

  function startCreate() {
    setDraft(emptyDraft)
    setMessage('')
    setError('')
    setView('editor')
  }

  function editPost(post: Post) {
    setDraft({
      id: post.id,
      title: post.title,
      slug: post.slug,
      excerpt: post.excerpt,
      content: post.content,
      coverImage: post.coverImage ?? '',
      categoryId: post.category?.id ?? '',
      tagIds: post.tags.map((tag) => tag.id),
      status: post.status,
    })
    setMessage('')
    setError('')
    setView('editor')
  }

  function resetFilters() {
    setSearch('')
    setStatusFilter('ALL')
    setCategoryFilter('ALL')
    setTagFilter('ALL')
  }

  function logout() {
    localStorage.removeItem('adminToken')
    setToken('')
    setPosts([])
    setDraft(emptyDraft)
  }

  async function createTaxonomy(kind: 'categories' | 'tags') {
    const name = kind === 'categories' ? newCategoryName.trim() : newTagName.trim()
    if (!name) return

    setError('')
    setMessage('')

    try {
      const created = (await requestAdmin(`/api/taxonomies/${kind}`, {
        method: 'POST',
        body: JSON.stringify({ name, slug: createTaxonomySlug(kind, name) }),
      })) as { category?: Category; tag?: Tag }

      await loadTaxonomies()

      if (kind === 'categories' && created.category) {
        setNewCategoryName('')
        setDraft((current) => ({ ...current, categoryId: created.category?.id ?? '' }))
      }

      if (kind === 'tags' && created.tag) {
        setNewTagName('')
        setDraft((current) => ({ ...current, tagIds: [...current.tagIds, created.tag!.id] }))
      }

      setMessage(kind === 'categories' ? '分类已创建' : '标签已创建')
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : '创建失败')
    }
  }

  function toggleTag(tagId: string) {
    setDraft((current) => ({
      ...current,
      tagIds: current.tagIds.includes(tagId)
        ? current.tagIds.filter((id) => id !== tagId)
        : [...current.tagIds, tagId],
    }))
  }

  function insertMarkdown(before: string, after = '', placeholder = '') {
    const editor = editorRef.current
    const currentContent = draft.content

    if (!editor) {
      setDraft((current) => ({
        ...current,
        content: `${current.content}${before}${placeholder}${after}`,
      }))
      return
    }

    const start = editor.selectionStart
    const end = editor.selectionEnd
    const selectedText = currentContent.slice(start, end) || placeholder
    const nextContent =
      currentContent.slice(0, start) + before + selectedText + after + currentContent.slice(end)
    const cursorPosition = start + before.length + selectedText.length + after.length

    setDraft((current) => ({ ...current, content: nextContent }))

    window.requestAnimationFrame(() => {
      editor.focus()
      editor.setSelectionRange(cursorPosition, cursorPosition)
    })
  }

  if (!token) {
    return (
      <main className="admin-shell">
        <section className="login-panel">
          <a className="back-link" href="/">返回首页</a>
          <h1>博客管理</h1>
          <form onSubmit={handleLogin}>
            <label>
              管理密码
              <input
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="输入管理密码"
                type="password"
              />
            </label>
            <button type="submit">登录</button>
          </form>
          {error && <p className="error">{error}</p>}
        </section>
      </main>
    )
  }

  return (
    <main className="admin-shell">
      <header className="admin-header admin-header-pro">
        <div>
          <a className="back-link" href="/">返回首页</a>
          <h1>博客管理</h1>
          <p>管理文章、发布状态、分类、标签和封面图。</p>
        </div>
        <div className="admin-header-actions">
          <button className="ghost-button" type="button" onClick={loadAdminPosts}>刷新</button>
          <button type="button" onClick={startCreate}>新建文章</button>
          <button className="ghost-button" type="button" onClick={logout}>退出</button>
        </div>
      </header>

      {(message || error) && (
        <div className={error ? 'notice error' : 'notice success'}>{error || message}</div>
      )}

      {view === 'list' && (
        <>
          <section className="admin-stats" aria-label="文章统计">
            <div>
              <span>全部文章</span>
              <strong>{posts.length}</strong>
            </div>
            <div>
              <span>已发布</span>
              <strong>{publishedCount}</strong>
            </div>
            <div>
              <span>草稿</span>
              <strong>{draftCount}</strong>
            </div>
            <div>
              <span>筛选结果</span>
              <strong>{filteredPosts.length}</strong>
            </div>
          </section>

          <section className="admin-toolbar" aria-label="文章筛选">
            <label>
              搜索
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="标题、slug 或摘要"
              />
            </label>
            <label>
              状态
              <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as 'ALL' | PostStatus)}>
                <option value="ALL">全部状态</option>
                <option value="PUBLISHED">已发布</option>
                <option value="DRAFT">草稿</option>
              </select>
            </label>
            <label>
              分类
              <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}>
                <option value="ALL">全部分类</option>
                <option value="NONE">未分类</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>{category.name}</option>
                ))}
              </select>
            </label>
            <label>
              标签
              <select value={tagFilter} onChange={(event) => setTagFilter(event.target.value)}>
                <option value="ALL">全部标签</option>
                {tags.map((tag) => (
                  <option key={tag.id} value={tag.id}>{tag.name}</option>
                ))}
              </select>
            </label>
            <button className="ghost-button" type="button" onClick={resetFilters}>清空</button>
          </section>

          <section className="admin-table-card">
            <div className="admin-table-head">
              <h2>文章列表</h2>
              <span>{filteredPosts.length} 条</span>
            </div>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>标题</th>
                    <th>状态</th>
                    <th>分类</th>
                    <th>标签</th>
                    <th>发布时间</th>
                    <th>操作</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPosts.map((post) => (
                    <tr key={post.id}>
                      <td>
                        <strong>{post.title}</strong>
                        <small>{post.slug}</small>
                      </td>
                      <td>
                        <span className={post.status === 'PUBLISHED' ? 'status-pill published' : 'status-pill draft'}>
                          {post.status === 'PUBLISHED' ? '已发布' : '草稿'}
                        </span>
                      </td>
                      <td>{post.category?.name ?? '未分类'}</td>
                      <td>
                        <div className="table-tags">
                          {post.tags.length > 0 ? post.tags.map((tag) => <span key={tag.id}>{tag.name}</span>) : '无'}
                        </div>
                      </td>
                      <td>{formatDate(post.publishedAt)}</td>
                      <td>
                        <div className="table-actions">
                          <a className="ghost-link" href={`/posts/${post.slug}`}>查看</a>
                          <button className="ghost-button" type="button" onClick={() => editPost(post)}>编辑</button>
                          <button className="danger-button" type="button" onClick={() => deletePost(post.id)}>删除</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredPosts.length === 0 && (
                    <tr>
                      <td colSpan={6}>
                        <p className="muted">没有匹配的文章。</p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {view === 'editor' && (
        <form className="editor-panel editor-panel-pro" onSubmit={handleSubmit}>
          <div className="editor-head">
            <div>
              <p className="section-label">{isEditing ? 'Edit Post' : 'New Post'}</p>
              <h2>{isEditing ? '编辑文章' : '新建文章'}</h2>
            </div>
            <div className="editor-actions">
              <button className="ghost-button" type="button" onClick={() => setView('list')}>返回列表</button>
              <button className="ghost-button" type="button" onClick={() => setView('preview')}>预览</button>
              <button type="submit">{isEditing ? '保存修改' : '创建文章'}</button>
            </div>
          </div>

          <section className="editor-section">
            <h3>基础信息</h3>
            <div className="form-grid">
              <label>
                标题
                <input
                  value={draft.title}
                  onChange={(event) => {
                    const title = event.target.value
                    setDraft((current) => ({ ...current, title, slug: current.slug || createSlug(title) }))
                  }}
                  placeholder="文章标题"
                />
              </label>
              <label>
                Slug
                <input
                  value={draft.slug}
                  onChange={(event) => setDraft((current) => ({ ...current, slug: createSlug(event.target.value) }))}
                  placeholder="my-first-post"
                />
              </label>
              <label>
                状态
                <select
                  value={draft.status}
                  onChange={(event) => setDraft((current) => ({ ...current, status: event.target.value as PostStatus }))}
                >
                  <option value="DRAFT">草稿</option>
                  <option value="PUBLISHED">发布</option>
                </select>
              </label>
              <label>
                分类
                <select
                  value={draft.categoryId}
                  onChange={(event) => setDraft((current) => ({ ...current, categoryId: event.target.value }))}
                >
                  <option value="">未分类</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>{category.name}</option>
                  ))}
                </select>
              </label>
            </div>
          </section>

          <section className="editor-section">
            <h3>分类与标签</h3>
            <div className="taxonomy-grid">
              <label>
                新建分类
                <div className="inline-create">
                  <input
                    value={newCategoryName}
                    onChange={(event) => setNewCategoryName(event.target.value)}
                    placeholder="例如：随笔"
                  />
                  <button type="button" onClick={() => createTaxonomy('categories')}>添加</button>
                </div>
              </label>
              <label>
                新建标签
                <div className="inline-create">
                  <input
                    value={newTagName}
                    onChange={(event) => setNewTagName(event.target.value)}
                    placeholder="例如：React"
                  />
                  <button type="button" onClick={() => createTaxonomy('tags')}>添加</button>
                </div>
              </label>
            </div>
            <div className="tag-options">
              {tags.map((tag) => (
                <label className="tag-option" key={tag.id}>
                  <input checked={draft.tagIds.includes(tag.id)} type="checkbox" onChange={() => toggleTag(tag.id)} />
                  <span>{tag.name}</span>
                </label>
              ))}
              {tags.length === 0 && <p className="muted">还没有标签。</p>}
            </div>
          </section>

          <section className="editor-section">
            <h3>封面与摘要</h3>
            <label>
              封面图
              <div className="upload-row">
                <input
                  value={draft.coverImage}
                  onChange={(event) => setDraft((current) => ({ ...current, coverImage: event.target.value }))}
                  placeholder="/uploads/example.png"
                />
                <button type="button" onClick={() => document.getElementById('cover-upload')?.click()} disabled={isUploading}>
                  {isUploading ? '上传中' : '上传'}
                </button>
                <input accept="image/*" className="file-input" id="cover-upload" type="file" onChange={handleImageUpload} />
              </div>
            </label>
            {draft.coverImage && <img className="cover-preview" src={draft.coverImage} alt="文章封面预览" />}
            <label>
              摘要
              <textarea
                value={draft.excerpt}
                onChange={(event) => setDraft((current) => ({ ...current, excerpt: event.target.value }))}
                placeholder="用于文章列表和 SEO 的简短介绍"
                rows={3}
              />
            </label>
          </section>

          <section className="editor-section">
            <h3>正文</h3>
            <div className="rich-toolbar" aria-label="正文格式工具栏">
              <button type="button" onClick={() => insertMarkdown('## ', '', '小标题')}>H2</button>
              <button type="button" onClick={() => insertMarkdown('### ', '', '小标题')}>H3</button>
              <button type="button" onClick={() => insertMarkdown('**', '**', '加粗文字')}>B</button>
              <button type="button" onClick={() => insertMarkdown('> ', '', '引用内容')}>引用</button>
              <button type="button" onClick={() => insertMarkdown('- ', '', '列表项')}>列表</button>
              <button type="button" onClick={() => insertMarkdown('`', '`', '代码')}>代码</button>
              <button type="button" onClick={() => insertMarkdown('\n```\n', '\n```\n', '代码块')}>代码块</button>
              <button type="button" onClick={() => insertMarkdown('[', '](https://)', '链接文字')}>链接</button>
            </div>
            <label className="content-editor-label">
              Markdown 正文
              <textarea
                ref={editorRef}
                className="content-editor"
                value={draft.content}
                onChange={(event) => setDraft((current) => ({ ...current, content: event.target.value }))}
                placeholder="开始写作..."
                rows={28}
              />
            </label>
            <div className="editor-footnote">
              <span>{draft.content.length} 字符</span>
              <span>{estimateReadingMinutes(draft.content)} 分钟阅读</span>
            </div>
          </section>
        </form>
      )}

      {view === 'preview' && (
        <section className="admin-preview-page">
          <header className="preview-header">
            <div>
              <p className="section-label">Preview</p>
              <h2>{draft.title || '未命名文章'}</h2>
              <p>{draft.excerpt || '还没有摘要。'}</p>
            </div>
            <div className="editor-actions">
              <button className="ghost-button" type="button" onClick={() => setView('editor')}>返回编辑</button>
              <button type="button" onClick={() => setView('list')}>返回列表</button>
            </div>
          </header>

          {draft.coverImage && <img className="reader-cover" src={draft.coverImage} alt="" />}

          <div className="reader-layout preview-layout">
            {previewArticle.toc.length > 0 && (
              <aside className="toc-panel" aria-label="文章目录">
                <strong>目录</strong>
                <nav>
                  {previewArticle.toc.map((item) => (
                    <a className={item.level === 3 ? 'toc-child' : ''} href={`#${item.id}`} key={item.id}>
                      {item.text}
                    </a>
                  ))}
                </nav>
              </aside>
            )}
            <section className="article-body" dangerouslySetInnerHTML={{ __html: previewArticle.html }} />
          </div>
        </section>
      )}
    </main>
  )
}

function PostPage() {
  const slug = decodeURIComponent(window.location.pathname.replace('/posts/', ''))
  const [post, setPost] = useState<Post | null>(null)
  const [posts, setPosts] = useState<Post[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function loadPost() {
      try {
        const [postResponse, postsResponse] = await Promise.all([
          fetch(`/api/posts/${slug}`),
          fetch('/api/posts'),
        ])
        if (!postResponse.ok) {
          throw new Error(postResponse.status === 404 ? '文章不存在或尚未发布' : '文章加载失败')
        }

        const postData = (await postResponse.json()) as { post: Post }
        const postsData = postsResponse.ok ? ((await postsResponse.json()) as { posts: Post[] }) : { posts: [] }

        setPost(postData.post)
        setPosts(postsData.posts)
        document.title = `${postData.post.title} - Blog`
        setMetaDescription(postData.post.excerpt)
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : '文章加载失败')
      } finally {
        setIsLoading(false)
      }
    }

    loadPost()
  }, [slug])

  const articleContent = useMemo(() => buildArticleContent(post?.content ?? ''), [post?.content])
  const readingMinutes = useMemo(() => estimateReadingMinutes(post?.content ?? ''), [post?.content])
  const currentIndex = posts.findIndex((item) => item.slug === slug)
  const newerPost = currentIndex > 0 ? posts[currentIndex - 1] : null
  const olderPost = currentIndex >= 0 && currentIndex < posts.length - 1 ? posts[currentIndex + 1] : null
  const relatedPosts = post
    ? posts
        .filter((item) => item.slug !== post.slug)
        .filter((item) => item.category?.id && item.category.id === post.category?.id)
        .slice(0, 3)
    : []

  return (
    <main className="reader-shell">
      <header className="reader-header">
        <a className="back-link" href="/">返回首页</a>
        <a className="brand" href="/">Blog</a>
      </header>

      {isLoading && <p className="muted">正在加载文章...</p>}

      {!isLoading && error && (
        <section className="empty-state">
          <h1>{error}</h1>
          <p>你可以回到首页查看已经发布的文章。</p>
          <a href="/">返回首页</a>
        </section>
      )}

      {!isLoading && post && (
        <article className="reader-article">
          <header>
            <p className="meta">
              {post.category?.name ?? '未分类'} · {formatDate(post.publishedAt)} · {readingMinutes} 分钟阅读
            </p>
            <h1>{post.title}</h1>
            <p>{post.excerpt}</p>
            {post.tags.length > 0 && (
              <div className="tag-list">
                {post.tags.map((tag) => <span key={tag.id}>{tag.name}</span>)}
              </div>
            )}
          </header>

          {post.coverImage && <img className="reader-cover" src={post.coverImage} alt="" />}

          <div className="reader-layout">
            {articleContent.toc.length > 0 && (
              <aside className="toc-panel" aria-label="文章目录">
                <strong>目录</strong>
                <nav>
                  {articleContent.toc.map((item) => (
                    <a className={item.level === 3 ? 'toc-child' : ''} href={`#${item.id}`} key={item.id}>
                      {item.text}
                    </a>
                  ))}
                </nav>
              </aside>
            )}
            <section className="article-body" dangerouslySetInnerHTML={{ __html: articleContent.html }} />
          </div>

          <nav className="post-navigation" aria-label="文章导航">
            {newerPost ? (
              <a href={`/posts/${newerPost.slug}`}>
                <span>上一篇</span>
                <strong>{newerPost.title}</strong>
              </a>
            ) : <span />}
            {olderPost ? (
              <a href={`/posts/${olderPost.slug}`}>
                <span>下一篇</span>
                <strong>{olderPost.title}</strong>
              </a>
            ) : <span />}
          </nav>

          {relatedPosts.length > 0 && (
            <section className="related-posts">
              <p className="section-label">Related</p>
              <h2>同分类文章</h2>
              <div>
                {relatedPosts.map((item) => (
                  <a href={`/posts/${item.slug}`} key={item.id}>{item.title}</a>
                ))}
              </div>
            </section>
          )}
        </article>
      )}
    </main>
  )
}

function App() {
  if (window.location.pathname.startsWith('/admin')) return <AdminPage />
  if (window.location.pathname.startsWith('/posts/')) return <PostPage />
  return <HomePage />
}

export default App
