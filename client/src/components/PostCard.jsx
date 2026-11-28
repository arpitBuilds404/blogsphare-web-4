import { Link } from 'react-router-dom';

export default function PostCard({ post }) {
  const date = new Date(post.createdAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
  return (
    <article className="card">
      <h2><Link to={`/post/${post._id}`}>{post.title}</Link></h2>
      <p className="meta">
        <Link to={`/u/${post.author.username}`}>{post.author.username}</Link> on {date}
        {post.status === 'draft' && <span className="draft">Draft</span>}
      </p>
      <p className="excerpt">{post.content}{post.content.length >= 220 && '…'}</p>
      <div className="row">
        {post.tags.map((t) => <Link key={t} to={`/?tag=${t}`} className="tag">#{t}</Link>)}
        <span className="muted likes">{post.likeCount} {post.likeCount === 1 ? 'like' : 'likes'}</span>
      </div>
    </article>
  );
}
