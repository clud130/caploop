import { Link } from 'react-router-dom';
import { Card, EmptyState } from '../components/ui.jsx';

export default function NotFound() {
  return (
    <Card>
      <EmptyState title="Page not found" text="This address does not exist, or your role cannot open it." action={<Link className="btn" to="/">Go to the dashboard</Link>} />
    </Card>
  );
}
