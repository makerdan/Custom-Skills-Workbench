-- Authored only. Apply to a separately authorized isolated SQLite connection.
-- Additive namespace: no DROP, renumbering, legacy schema changes or live grants.
CREATE TABLE core6_namespace(
 project TEXT PRIMARY KEY, namespace TEXT NOT NULL UNIQUE,
 high_water INTEGER NOT NULL CHECK(high_water>=0),
 epoch INTEGER NOT NULL CHECK(epoch>0),
 allocation TEXT NOT NULL CHECK(allocation IN ('fenced','reconciled')),
 revision INTEGER NOT NULL CHECK(revision>0), reconciliation TEXT);
CREATE TABLE core6_ids(
 project TEXT NOT NULL REFERENCES core6_namespace(project),
 ordinal INTEGER NOT NULL CHECK(ordinal>0), local_id TEXT NOT NULL,
 disposition TEXT NOT NULL CHECK(disposition IN ('reserved','task','tombstone','historical')),
 origin TEXT NOT NULL, PRIMARY KEY(project,ordinal), UNIQUE(project,local_id));
CREATE TRIGGER core6_ids_no_delete BEFORE DELETE ON core6_ids
 BEGIN SELECT RAISE(ABORT,'permanent identity'); END;
CREATE TRIGGER core6_ids_no_rekey BEFORE UPDATE OF project,ordinal,local_id,origin ON core6_ids
 BEGIN SELECT RAISE(ABORT,'permanent identity'); END;
CREATE TRIGGER core6_ids_no_resurrection BEFORE UPDATE OF disposition ON core6_ids
 WHEN OLD.disposition IN ('tombstone','historical') AND NEW.disposition!=OLD.disposition
 BEGIN SELECT RAISE(ABORT,'terminal identity'); END;
CREATE TRIGGER core6_namespace_no_delete BEFORE DELETE ON core6_namespace
 BEGIN SELECT RAISE(ABORT,'permanent namespace'); END;
CREATE TRIGGER core6_namespace_monotone BEFORE UPDATE ON core6_namespace
 WHEN NEW.project!=OLD.project OR NEW.namespace!=OLD.namespace
 OR NEW.high_water<OLD.high_water OR NEW.epoch<OLD.epoch OR NEW.revision<=OLD.revision
 BEGIN SELECT RAISE(ABORT,'namespace regression'); END;
CREATE TABLE core6_decisions(
 ref TEXT PRIMARY KEY, project TEXT NOT NULL, local_id TEXT NOT NULL,
 version INTEGER NOT NULL CHECK(version>0), binding TEXT NOT NULL,
 payload TEXT NOT NULL, provenance TEXT NOT NULL);
CREATE TABLE core6_tasks(
 project TEXT NOT NULL, local_id TEXT NOT NULL, revision INTEGER NOT NULL CHECK(revision>0),
 state TEXT NOT NULL CHECK(state IN ('draft','active','suspended','terminal')),
 binding TEXT, decision_ref TEXT REFERENCES core6_decisions(ref),
 mode TEXT CHECK(mode IS NULL OR mode IN ('validated','owner_direction','cancelled','failed')),
 assessment TEXT, repairs TEXT NOT NULL DEFAULT '[]',
 PRIMARY KEY(project,local_id), FOREIGN KEY(project,local_id) REFERENCES core6_ids(project,local_id));
CREATE TRIGGER core6_tasks_no_reopen BEFORE UPDATE ON core6_tasks
 WHEN OLD.state='terminal' OR NEW.revision<=OLD.revision
 OR NEW.project!=OLD.project OR NEW.local_id!=OLD.local_id
 BEGIN SELECT RAISE(ABORT,'terminal or stale task'); END;
CREATE TRIGGER core6_tasks_no_delete BEFORE DELETE ON core6_tasks
 BEGIN SELECT RAISE(ABORT,'retained task'); END;
CREATE TABLE core6_grants(
 ref TEXT PRIMARY KEY, project TEXT NOT NULL, epoch INTEGER NOT NULL,
 clock_lineage TEXT NOT NULL, original_deadline INTEGER NOT NULL CHECK(original_deadline>0),
 allowance TEXT NOT NULL, consumed TEXT NOT NULL, reserved TEXT NOT NULL,
 decision_ref TEXT NOT NULL, revision INTEGER NOT NULL CHECK(revision>0));
CREATE TRIGGER core6_grants_no_reset BEFORE UPDATE ON core6_grants
 WHEN NEW.ref!=OLD.ref OR NEW.project!=OLD.project OR NEW.epoch!=OLD.epoch
 OR NEW.clock_lineage!=OLD.clock_lineage OR NEW.original_deadline!=OLD.original_deadline
 OR NEW.allowance!=OLD.allowance OR NEW.decision_ref!=OLD.decision_ref
 OR NEW.revision<=OLD.revision
 BEGIN SELECT RAISE(ABORT,'original grant lineage'); END;
CREATE TRIGGER core6_grants_no_delete BEFORE DELETE ON core6_grants
 BEGIN SELECT RAISE(ABORT,'retained accounting'); END;
CREATE TRIGGER core6_grants_accounting_insert BEFORE INSERT ON core6_grants
 WHEN NOT json_valid(NEW.allowance) OR NOT json_valid(NEW.consumed) OR NOT json_valid(NEW.reserved)
 OR (SELECT count(*) FROM json_each(NEW.allowance))!=5
 OR (SELECT count(*) FROM json_each(NEW.consumed))!=5
 OR (SELECT count(*) FROM json_each(NEW.reserved))!=5
 OR EXISTS(SELECT 1 FROM json_each(NEW.allowance) AS a
   WHERE a.key NOT IN ('attempts','work_ms','capture_bytes','children','resources')
   OR a.type!='integer' OR a.value<0 OR a.value>2147483647
   OR COALESCE(json_type(NEW.consumed,'$.'||a.key),'missing')!='integer'
   OR COALESCE(json_type(NEW.reserved,'$.'||a.key),'missing')!='integer'
   OR json_extract(NEW.consumed,'$.'||a.key)<0 OR json_extract(NEW.reserved,'$.'||a.key)<0
   OR json_extract(NEW.consumed,'$.'||a.key)+json_extract(NEW.reserved,'$.'||a.key)>a.value)
 BEGIN SELECT RAISE(ABORT,'invalid original accounting'); END;
CREATE TRIGGER core6_grants_accounting_update BEFORE UPDATE ON core6_grants
 WHEN NOT json_valid(NEW.consumed) OR NOT json_valid(NEW.reserved)
 OR (SELECT count(*) FROM json_each(NEW.consumed))!=5
 OR (SELECT count(*) FROM json_each(NEW.reserved))!=5
 OR EXISTS(SELECT 1 FROM json_each(OLD.allowance) AS a
   WHERE COALESCE(json_type(NEW.consumed,'$.'||a.key),'missing')!='integer'
   OR COALESCE(json_type(NEW.reserved,'$.'||a.key),'missing')!='integer'
   OR json_extract(NEW.consumed,'$.'||a.key)<json_extract(OLD.consumed,'$.'||a.key)
   OR json_extract(NEW.reserved,'$.'||a.key)<0
   OR json_extract(NEW.consumed,'$.'||a.key)+json_extract(NEW.reserved,'$.'||a.key)>a.value)
 BEGIN SELECT RAISE(ABORT,'invalid retained accounting'); END;
CREATE TRIGGER core6_consumption_monotone BEFORE UPDATE ON core6_grants
 WHEN json_extract(NEW.consumed,'$.attempts')<json_extract(OLD.consumed,'$.attempts')
 OR json_extract(NEW.consumed,'$.work_ms')<json_extract(OLD.consumed,'$.work_ms')
 OR json_extract(NEW.consumed,'$.capture_bytes')<json_extract(OLD.consumed,'$.capture_bytes')
 OR json_extract(NEW.consumed,'$.children')<json_extract(OLD.consumed,'$.children')
 OR json_extract(NEW.consumed,'$.resources')<json_extract(OLD.consumed,'$.resources')
 BEGIN SELECT RAISE(ABORT,'consumption cannot reset'); END;
CREATE TRIGGER core6_decisions_no_update BEFORE UPDATE ON core6_decisions
 BEGIN SELECT RAISE(ABORT,'immutable decision'); END;
CREATE TRIGGER core6_decisions_no_delete BEFORE DELETE ON core6_decisions
 BEGIN SELECT RAISE(ABORT,'retained decision'); END;
CREATE TABLE core6_runs(
 ref TEXT PRIMARY KEY, project TEXT NOT NULL, subject TEXT NOT NULL,
 task_id TEXT, kind TEXT NOT NULL CHECK(kind IN ('task','bootstrap','planning','recovery')),
 request_key TEXT NOT NULL UNIQUE, task_revision INTEGER, binding TEXT NOT NULL,
 grant_ref TEXT NOT NULL REFERENCES core6_grants(ref),
 epoch INTEGER NOT NULL, clock_lineage TEXT NOT NULL,
 deadline INTEGER NOT NULL CHECK(deadline>0), reservation TEXT NOT NULL,
 state TEXT NOT NULL CHECK(state IN ('queued','reserved','registered','started','uncertain','finished','denied')),
 recovery_required INTEGER NOT NULL DEFAULT 1 CHECK(recovery_required IN (0,1)),
 finalized INTEGER NOT NULL DEFAULT 0 CHECK(finalized IN (0,1)),
 attempted INTEGER NOT NULL DEFAULT 0 CHECK(attempted IN (0,1)),
 started INTEGER NOT NULL DEFAULT 0 CHECK(started IN (0,1)),
 registration TEXT, snapshot TEXT NOT NULL, result TEXT, revision INTEGER NOT NULL);
CREATE UNIQUE INDEX core6_single_flight ON core6_runs(project,subject)
 WHERE recovery_required=1 OR finalized=0;
CREATE TRIGGER core6_runs_no_delete BEFORE DELETE ON core6_runs
 BEGIN SELECT RAISE(ABORT,'retained run'); END;
CREATE TRIGGER core6_runs_no_reopen BEFORE UPDATE ON core6_runs
 WHEN OLD.finalized=1 OR NEW.ref!=OLD.ref OR NEW.project!=OLD.project
 OR NEW.subject!=OLD.subject OR NEW.grant_ref!=OLD.grant_ref
 OR NEW.deadline!=OLD.deadline OR NEW.clock_lineage!=OLD.clock_lineage
 OR NEW.binding!=OLD.binding OR NEW.reservation!=OLD.reservation
 OR NEW.attempted<OLD.attempted OR NEW.started<OLD.started OR NEW.revision<=OLD.revision
 BEGIN SELECT RAISE(ABORT,'retained run lineage'); END;
CREATE TABLE core6_resources(
 project TEXT NOT NULL, resource TEXT NOT NULL, run_ref TEXT NOT NULL REFERENCES core6_runs(ref),
 PRIMARY KEY(project,resource));
CREATE TABLE core6_audit(
 seq INTEGER PRIMARY KEY AUTOINCREMENT, request_key TEXT NOT NULL UNIQUE,
 project TEXT NOT NULL, epoch INTEGER NOT NULL, kind TEXT NOT NULL,
 payload TEXT NOT NULL, payload_digest TEXT NOT NULL);
CREATE TABLE core6_requests(
 request_key TEXT PRIMARY KEY, operation_digest TEXT NOT NULL, result TEXT NOT NULL);
CREATE TABLE core6_history(
 project TEXT NOT NULL, source TEXT NOT NULL, digest TEXT NOT NULL, payload TEXT NOT NULL,
 PRIMARY KEY(project,source));
CREATE TRIGGER core6_history_no_delete BEFORE DELETE ON core6_history
 BEGIN SELECT RAISE(ABORT,'retained history'); END;
CREATE TRIGGER core6_history_no_update BEFORE UPDATE ON core6_history
 BEGIN SELECT RAISE(ABORT,'immutable history'); END;
CREATE TRIGGER core6_audit_no_delete BEFORE DELETE ON core6_audit
 BEGIN SELECT RAISE(ABORT,'retained audit'); END;
CREATE TRIGGER core6_audit_no_update BEFORE UPDATE ON core6_audit
 BEGIN SELECT RAISE(ABORT,'immutable audit'); END;
