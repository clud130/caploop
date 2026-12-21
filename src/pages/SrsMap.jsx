import { Link } from 'react-router-dom';
import { Card, PageHeader, Table } from '../components/ui.jsx';

// Where each screen comes from in the manuscript. This answers "point to the SRS requirement behind each screen".
const MAP = [
  ['Sign in', '/login', 'All', 'Figure 9: all users log in', 'Table 14 users, user_roles', 'Inactive accounts are refused'],
  ['Dashboard', '/', 'All', 'Figure 2 closed loop; Figure 12 function 5 (alerts, dashboards)', 'Tables 14 to 16', 'Per-role dashboard'],
  ['My group (register)', '/group', 'Student', 'Figure 7: register group, advisor agreement', 'capstone_groups, group_members, advisor_agreements', 'Validated form, advisor from list'],
  ['Forms and files', '/forms', 'Student, Advisor, Coordinator, Chairperson', 'Figure 7: submit Gantt chart, amendment, Project 2 items; endorsements and approvals', 'form_records, files', 'Upload limited by type and size'],
  ['Defenses', '/defenses', 'All', 'Figure 8: schedule defense, release paper; chairperson approves defense and panel', 'defenses, panel_assignments', 'Paper released automatically from the setting'],
  ['Rating sheet', '/rate/:id', 'Panel Member', 'Figure 8: fill and submit rating sheet; levels 20, 50, 70, 90, 100 with descriptors', 'rating_sheets, ratings, rubric_levels', 'Weighted overall rating computed'],
  ['Calibration view', '/calibration/:id', 'Coordinator, Chairperson', 'Figure 8: view calibration; Objective 2', 'ratings, system_settings (calibration_threshold)', 'Flags differences at the threshold'],
  ['Record outcome', '/outcome/:id', 'Coordinator', 'Figure 8 and Figure 10: record outcome, lock scores', 'defenses.outcome, is_locked', 'Locks at the verdict, not at submission'],
  ['Comments', '/comments', 'Panel Member, Coordinator', 'Figure 8 and Figure 11: record comments; coordinator merges into items', 'panel_comments, revision_items, item_sources', 'Several comments become one item'],
  ['Revisions', '/revisions', 'All', 'Figure 11: address item, verify or return; advisor monitors', 'revision_items, revision_responses, verifications', 'TC-RV-05: approval blocked until all Verified'],
  ['Lifecycle', '/lifecycle', 'Advisor, Coordinator, Chairperson', 'Figure 7 and Figure 10: status view of all groups replaces the paper folder', 'capstone_groups, form_records', 'Stepper follows Figure 10'],
  ['Notifications', '/notifications', 'All', 'Figure 9: receive notifications', 'notifications', 'Mark as read'],
  ['Accounts and roles', '/accounts', 'Administrator', 'Figure 9: manage accounts and roles', 'users, roles, user_roles', 'Roles checked on every screen'],
  ['Rubrics', '/rubrics', 'Administrator, Coordinator', 'Figure 9: configure rubric', 'rubrics, rubric_criteria', 'Weights must total 100'],
  ['Settings', '/settings', 'Administrator, Coordinator', 'Figure 9: configure settings', 'system_settings', 'paper_release_days, calibration_threshold'],
  ['Audit report', '/audit', 'Administrator, Coordinator, Chairperson', 'Figure 9: view audit and evidence report', 'audit_logs', 'Old and new values, CSV download'],
].map(([screen, route, roles, requirement, data, note]) => ({ screen, route, roles, requirement, data, note }));

export default function SrsMap() {
  return (
    <>
      <PageHeader title="SRS map" srs="Chapter 5 · Tables 13 to 16 · Figures 7 to 17" />
      <Card>
        <p>Each screen traces back to the manuscript. Use the "SRS" label at the top of every screen to jump here. When the SRS numbers its requirements (FR and NFR IDs), replace the references below with those IDs.</p>
        <Table rowKey="route" rows={MAP} columns={[
          { label: 'Screen', render: (r) => (r.route.includes(':') || r.route === '/login' ? r.screen : <Link to={r.route}>{r.screen}</Link>) },
          { label: 'Roles', key: 'roles' },
          { label: 'Requirement in the manuscript', key: 'requirement' },
          { label: 'Data (dictionary)', key: 'data' },
          { label: 'Notes', key: 'note' },
        ]} />
      </Card>
    </>
  );
}
