-- Accounts and workspaces (owned by Better Auth). These are global tables:
-- they are read before a workspace is known, so the API scopes them itself.
CREATE TABLE users (
  id uuid PRIMARY KEY,
  name text NOT NULL,
  email text NOT NULL UNIQUE,
  email_verified boolean NOT NULL DEFAULT false,
  image text,
  created_at timestamptz(3) NOT NULL DEFAULT now(),
  updated_at timestamptz(3) NOT NULL DEFAULT now()
);
CREATE TABLE organizations (
  id uuid PRIMARY KEY,
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  logo text,
  metadata text,
  created_at timestamptz(3) NOT NULL DEFAULT now()
);
CREATE TABLE sessions (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  token text NOT NULL UNIQUE,
  expires_at timestamptz(3) NOT NULL,
  ip_address text,
  user_agent text,
  active_organization_id text,
  created_at timestamptz(3) NOT NULL DEFAULT now(),
  updated_at timestamptz(3) NOT NULL DEFAULT now()
);
CREATE INDEX ix_sessions__user ON sessions (user_id);
CREATE TABLE accounts (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  account_id text NOT NULL,
  provider_id text NOT NULL,
  access_token text,
  refresh_token text,
  id_token text,
  access_token_expires_at timestamptz(3),
  refresh_token_expires_at timestamptz(3),
  scope text,
  password text,
  created_at timestamptz(3) NOT NULL DEFAULT now(),
  updated_at timestamptz(3) NOT NULL DEFAULT now()
);
CREATE INDEX ix_accounts__user ON accounts (user_id);
CREATE TABLE verifications (
  id uuid PRIMARY KEY,
  identifier text NOT NULL,
  value text NOT NULL,
  expires_at timestamptz(3) NOT NULL,
  created_at timestamptz(3) NOT NULL DEFAULT now(),
  updated_at timestamptz(3) NOT NULL DEFAULT now()
);
CREATE INDEX ix_verifications__identifier ON verifications (identifier);
CREATE TABLE members (
  id uuid PRIMARY KEY,
  organization_id uuid NOT NULL REFERENCES organizations ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  role text NOT NULL,
  created_at timestamptz(3) NOT NULL DEFAULT now(),
  UNIQUE (organization_id, user_id)
);
CREATE INDEX ix_members__user ON members (user_id);
CREATE TABLE invitations (
  id uuid PRIMARY KEY,
  organization_id uuid NOT NULL REFERENCES organizations ON DELETE CASCADE,
  inviter_id uuid NOT NULL REFERENCES users ON DELETE CASCADE,
  email text NOT NULL,
  role text,
  status text NOT NULL,
  expires_at timestamptz(3) NOT NULL,
  created_at timestamptz(3) NOT NULL DEFAULT now()
);
CREATE INDEX ix_invitations__organization ON invitations (organization_id);
CREATE INDEX ix_invitations__inviter ON invitations (inviter_id);
CREATE INDEX ix_invitations__email ON invitations (email);

-- Tenant tables. User ids have no foreign key: a former member stays on
-- the history. NO ACTION lets a workspace delete cascade in one statement.
CREATE TABLE projects (
  id uuid PRIMARY KEY,
  tenant_id uuid NOT NULL REFERENCES organizations ON DELETE CASCADE,
  seq bigint GENERATED ALWAYS AS IDENTITY,
  name text NOT NULL,
  description text NOT NULL,
  accent text NOT NULL,
  archived boolean NOT NULL DEFAULT false,
  UNIQUE (tenant_id, id)
);
CREATE UNIQUE INDEX uq_projects__name ON projects (tenant_id, lower(name));

CREATE TABLE tasks (
  id uuid PRIMARY KEY,
  tenant_id uuid NOT NULL REFERENCES organizations ON DELETE CASCADE,
  project_id uuid NOT NULL,
  assignee_id uuid NOT NULL,
  title text NOT NULL,
  description text NOT NULL,
  start_day date NOT NULL,
  due_day date NOT NULL,
  stage text NOT NULL CHECK (stage IN ('To do', 'In progress', 'In review', 'Done')),
  priority text NOT NULL CHECK (priority IN ('High', 'Medium', 'Low')),
  labels text[] NOT NULL DEFAULT '{}',
  version integer NOT NULL DEFAULT 1,
  position integer NOT NULL,
  CHECK (start_day <= due_day),
  UNIQUE (tenant_id, id),
  FOREIGN KEY (tenant_id, project_id) REFERENCES projects (tenant_id, id)
);
CREATE INDEX ix_tasks__project ON tasks (tenant_id, project_id);
CREATE INDEX ix_tasks__position ON tasks (tenant_id, position);

CREATE TABLE subtasks (
  id uuid PRIMARY KEY,
  tenant_id uuid NOT NULL REFERENCES organizations ON DELETE CASCADE,
  seq bigint GENERATED ALWAYS AS IDENTITY,
  task_id uuid NOT NULL,
  title text NOT NULL,
  done boolean NOT NULL DEFAULT false,
  FOREIGN KEY (tenant_id, task_id) REFERENCES tasks (tenant_id, id) ON DELETE CASCADE
);
CREATE INDEX ix_subtasks__task ON subtasks (tenant_id, task_id);

CREATE TABLE comments (
  id uuid PRIMARY KEY,
  tenant_id uuid NOT NULL REFERENCES organizations ON DELETE CASCADE,
  seq bigint GENERATED ALWAYS AS IDENTITY,
  task_id uuid NOT NULL,
  author_id uuid NOT NULL,
  body text NOT NULL,
  created_at timestamptz(3) NOT NULL,
  FOREIGN KEY (tenant_id, task_id) REFERENCES tasks (tenant_id, id) ON DELETE CASCADE
);
CREATE INDEX ix_comments__task ON comments (tenant_id, task_id);

CREATE TABLE activities (
  id uuid PRIMARY KEY,
  tenant_id uuid NOT NULL REFERENCES organizations ON DELETE CASCADE,
  seq bigint GENERATED ALWAYS AS IDENTITY,
  task_id uuid NOT NULL,
  actor_id uuid NOT NULL,
  action text NOT NULL,
  created_at timestamptz(3) NOT NULL,
  UNIQUE (tenant_id, id),
  FOREIGN KEY (tenant_id, task_id) REFERENCES tasks (tenant_id, id) ON DELETE CASCADE
);
CREATE INDEX ix_activities__task ON activities (tenant_id, task_id);
CREATE INDEX ix_activities__seq ON activities (tenant_id, seq);

CREATE TABLE activity_reads (
  tenant_id uuid NOT NULL REFERENCES organizations ON DELETE CASCADE,
  user_id uuid NOT NULL,
  activity_id uuid NOT NULL,
  PRIMARY KEY (tenant_id, user_id, activity_id),
  FOREIGN KEY (tenant_id, activity_id) REFERENCES activities (tenant_id, id) ON DELETE CASCADE
);
CREATE INDEX ix_activity_reads__activity ON activity_reads (tenant_id, activity_id);

CREATE TABLE documents (
  id uuid PRIMARY KEY,
  tenant_id uuid NOT NULL REFERENCES organizations ON DELETE CASCADE,
  seq bigint GENERATED ALWAYS AS IDENTITY,
  project_id uuid,
  title text NOT NULL,
  body text NOT NULL,
  updated_at timestamptz(3) NOT NULL,
  version integer NOT NULL DEFAULT 1,
  FOREIGN KEY (tenant_id, project_id) REFERENCES projects (tenant_id, id)
);
CREATE INDEX ix_documents__project ON documents (tenant_id, project_id);

CREATE TABLE time_entries (
  id uuid PRIMARY KEY,
  tenant_id uuid NOT NULL REFERENCES organizations ON DELETE CASCADE,
  seq bigint GENERATED ALWAYS AS IDENTITY,
  user_id uuid NOT NULL,
  task_id uuid NOT NULL,
  day date NOT NULL,
  minutes integer NOT NULL CHECK (minutes BETWEEN 1 AND 1440),
  note text NOT NULL,
  FOREIGN KEY (tenant_id, task_id) REFERENCES tasks (tenant_id, id) ON DELETE CASCADE
);
CREATE INDEX ix_time_entries__task ON time_entries (tenant_id, task_id);

CREATE TABLE issues (
  id uuid PRIMARY KEY,
  tenant_id uuid NOT NULL REFERENCES organizations ON DELETE CASCADE,
  seq bigint GENERATED ALWAYS AS IDENTITY,
  project_id uuid,
  task_id uuid,
  assignee_id uuid NOT NULL,
  title text NOT NULL,
  description text NOT NULL,
  severity text NOT NULL,
  status text NOT NULL,
  created_at timestamptz(3) NOT NULL,
  version integer NOT NULL DEFAULT 1,
  FOREIGN KEY (tenant_id, project_id) REFERENCES projects (tenant_id, id),
  FOREIGN KEY (tenant_id, task_id) REFERENCES tasks (tenant_id, id)
);
CREATE INDEX ix_issues__project ON issues (tenant_id, project_id);
CREATE INDEX ix_issues__task ON issues (tenant_id, task_id);

CREATE TABLE test_cases (
  id uuid PRIMARY KEY,
  tenant_id uuid NOT NULL REFERENCES organizations ON DELETE CASCADE,
  seq bigint GENERATED ALWAYS AS IDENTITY,
  project_id uuid,
  title text NOT NULL,
  steps text NOT NULL,
  result text NOT NULL,
  FOREIGN KEY (tenant_id, project_id) REFERENCES projects (tenant_id, id)
);
CREATE INDEX ix_test_cases__project ON test_cases (tenant_id, project_id);

-- One running timer per person across all workspaces, so not tenant-scoped.
CREATE TABLE timers (
  user_id uuid PRIMARY KEY REFERENCES users ON DELETE CASCADE,
  workspace_id uuid NOT NULL REFERENCES organizations ON DELETE CASCADE,
  task_id uuid NOT NULL,
  started_at timestamptz(3) NOT NULL
);
CREATE INDEX ix_timers__workspace ON timers (workspace_id);

SELECT app.enable_tenant_rls(t::regclass) FROM unnest(ARRAY[
  'projects', 'tasks', 'subtasks', 'comments', 'activities', 'activity_reads',
  'documents', 'time_entries', 'issues', 'test_cases'
]) AS t;

-- The reporting role must never read password hashes or session tokens.
REVOKE SELECT ON accounts, sessions, verifications FROM trueteams_readonly;
