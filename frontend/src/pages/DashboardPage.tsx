import { ArrowRight, Calendar, Kanban, Plus, Users } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { AppLayout } from '../components/layout/AppLayout';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardBody, CardHeader } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { Spinner } from '../components/ui/Spinner';
import { Stat } from '../components/ui/Stat';
import { useLeads, useRecentActivities } from '../hooks/useLeads';
import { useStages } from '../hooks/useStages';
import { useAuth } from '../lib/auth';
import { formatDate, formatDateTime, getGreeting } from '../lib/utils';
import type { Activity, LeadStage } from '../types';

function formatActivityText(a: Activity): string {
  const actor = a.actorId?.name || 'Someone';
  switch (a.action) {
    case 'LEAD_CREATED':
      return `${actor} created this lead`;
    case 'LEAD_UPDATED':
      return `${actor} updated lead details`;
    case 'LEAD_ASSIGNED':
      return `${actor} assigned lead to ${(a.newValue?.name as string) || 'employee'}`;
    case 'STAGE_CHANGED':
      return `${actor} moved stage: ${(a.oldValue?.stageName as string) || '?'} → ${(a.newValue?.stageName as string) || '?'}`;
    case 'NOTE_ADDED':
      return `${actor} added a note`;
    case 'LEAD_IMPORTED':
      return `${actor} imported this lead`;
    default:
      return `${actor} performed ${a.action}`;
  }
}

export function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data: leadsRes, isLoading: leadsLoading } = useLeads({ limit: 100 });
  const { data: stages = [] } = useStages();
  const { data: activities = [] } = useRecentActivities(10);

  const leads = leadsRes?.data || [];
  const totalLeads = leadsRes?.pagination?.total || leads.length;

  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  const thisMonthCount = leads.filter(
    (l) => new Date(l.createdAt) >= monthStart
  ).length;

  const assignedToMeCount = leads.filter((l) => {
    const assignee =
      typeof l.assignedTo === 'object' && l.assignedTo !== null
        ? l.assignedTo._id
        : l.assignedTo;
    return assignee === user?.id;
  }).length;

  const activeStages = stages.filter((s) => s.isActive);
  const stageCounts = activeStages.map((s) => ({
    stage: s,
    count: leads.filter((l) => {
      const sid = typeof l.stageId === 'object' ? l.stageId._id : l.stageId;
      return sid === s._id;
    }).length,
  }));
  const maxStageCount = Math.max(1, ...stageCounts.map((s) => s.count));

  return (
    <AppLayout
      crumbs={['Dashboard']}
      actions={
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            icon={<Kanban className="w-4 h-4" />}
            onClick={() => navigate('/pipeline')}
          >
            Pipeline
          </Button>
          <Button
            icon={<Plus className="w-4 h-4" />}
            onClick={() => navigate('/leads?new=1')}
          >
            New Lead
          </Button>
        </div>
      }
    >
      <div className="flex items-end justify-between gap-4 flex-wrap mb-5">
        <div>
          <h1 className="text-xl font-semibold text-[#111827] tracking-tight">
            {getGreeting()}, {user?.name?.split(' ')[0] || 'there'}
          </h1>
          <p className="text-[13px] text-[#6b7280] mt-0.5">
            {formatDate(new Date())} · Overview of your accessible leads and pipeline
          </p>
        </div>
      </div>

      {/* Stat Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        <Stat
          label="Accessible Leads"
          value={leadsLoading ? '—' : totalLeads}
          hint={`${thisMonthCount} added this month`}
          icon={<Users className="w-3.5 h-3.5" />}
          onClick={() => navigate('/leads')}
        />
        <Stat
          label="Assigned to Me"
          value={leadsLoading ? '—' : assignedToMeCount}
          hint="Leads under your ownership"
          icon={<Calendar className="w-3.5 h-3.5" />}
          tone="accent"
          onClick={() => navigate('/leads')}
        />
        <Stat
          label="Active Stages"
          value={activeStages.length}
          hint="Configured pipeline stages"
          icon={<Kanban className="w-3.5 h-3.5" />}
          onClick={() => navigate('/pipeline')}
        />
        <Stat
          label="Lead Visibility"
          value={user?.role === 'ADMIN' ? 'Admin' : user?.leadAccess || 'SELF'}
          hint={
            user?.role === 'ADMIN' || user?.leadAccess === 'ALL'
              ? 'Viewing all CRM leads'
              : 'Viewing assigned leads only'
          }
          tone="success"
        />
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-4 items-start">
        <div className="flex flex-col gap-4">
          {/* Pipeline Breakdown */}
          <Card>
            <CardHeader
              title="Pipeline breakdown"
              subtitle="Distribution of leads across stages"
              action={
                <Link
                  to="/pipeline"
                  className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#2c1f5e] hover:underline"
                >
                  Open board <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              }
            />
            <CardBody>
              {leadsLoading ? (
                <div className="py-8 flex justify-center">
                  <Spinner />
                </div>
              ) : stageCounts.length === 0 ? (
                <EmptyState title="No stages configured" />
              ) : (
                <div className="space-y-2.5">
                  {stageCounts.map(({ stage, count }) => (
                    <Link
                      key={stage._id}
                      to={`/leads?stageId=${stage._id}`}
                      className="grid grid-cols-[120px_1fr_44px] gap-3 items-center text-[13px] py-1 hover:bg-[#f9fafb] rounded-[6px] px-1 -mx-1 transition-colors"
                    >
                      <span className="text-[#4b5563] truncate font-medium">
                        {stage.name}
                      </span>
                      <div className="h-2.5 bg-[#f3f4f6] rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-r-[4px] transition-all duration-300"
                          style={{
                            width: `${(count / maxStageCount) * 100}%`,
                            backgroundColor: stage.color || '#2c1f5e',
                          }}
                        />
                      </div>
                      <span className="text-right font-semibold text-[#111827] tabular">
                        {count}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </CardBody>
          </Card>

          {/* Recent Leads */}
          <Card>
            <CardHeader
              title="Recent leads"
              action={
                <Link
                  to="/leads"
                  className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#2c1f5e] hover:underline"
                >
                  View all <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              }
            />
            <CardBody flush>
              {leadsLoading ? (
                <div className="py-8 flex justify-center">
                  <Spinner />
                </div>
              ) : leads.length === 0 ? (
                <EmptyState
                  title="No leads yet"
                  description="Create your first lead or import contacts from a CSV/XLSX file."
                  action={
                    <Button size="sm" onClick={() => navigate('/leads?new=1')}>
                      Add Lead
                    </Button>
                  }
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#e5e7eb] text-[12px] font-medium text-[#6b7280] bg-[#fcfcfd]">
                        <th className="py-2.5 px-4">Lead</th>
                        <th className="py-2.5 px-4">Stage</th>
                        <th className="py-2.5 px-4">Assigned</th>
                        <th className="py-2.5 px-4 text-right">Created</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#f3f4f6] text-[13px]">
                      {leads.slice(0, 6).map((lead) => {
                        const stage =
                          typeof lead.stageId === 'object'
                            ? (lead.stageId as LeadStage)
                            : null;
                        const assignee =
                          typeof lead.assignedTo === 'object' && lead.assignedTo
                            ? lead.assignedTo.name
                            : 'Unassigned';

                        return (
                          <tr
                            key={lead._id}
                            onClick={() => navigate(`/leads/${lead._id}`)}
                            className="hover:bg-[#f9fafb] cursor-pointer transition-colors"
                          >
                            <td className="py-2.5 px-4">
                              <div className="font-medium text-[#111827]">
                                {lead.name}
                              </div>
                              <div className="text-xs text-[#6b7280] tabular">
                                {lead.mobile}
                              </div>
                            </td>
                            <td className="py-2.5 px-4">
                              {stage && (
                                <Badge dot style={{ borderColor: stage.color, color: stage.color }}>
                                  {stage.name}
                                </Badge>
                              )}
                            </td>
                            <td className="py-2.5 px-4 text-[#4b5563]">
                              {assignee}
                            </td>
                            <td className="py-2.5 px-4 text-right text-[#6b7280] text-xs tabular">
                              {formatDate(lead.createdAt)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </CardBody>
          </Card>
        </div>

        {/* Recent Activity Timeline */}
        <Card>
          <CardHeader title="Recent activity" />
          <CardBody>
            {activities.length === 0 ? (
              <EmptyState
                title="No activity yet"
                description="Actions on leads will appear here."
              />
            ) : (
              <ul className="space-y-3.5">
                {activities.map((a, idx) => {
                  const leadObj =
                    typeof a.leadId === 'object' && a.leadId ? a.leadId : null;
                  return (
                    <li key={a._id} className="relative pl-6 text-[13px]">
                      {idx !== activities.length - 1 && (
                        <span className="absolute left-[6px] top-3 bottom-[-14px] w-px bg-[#e5e7eb]" />
                      )}
                      <span className="absolute left-0 top-1.5 w-[13px] h-[13px] rounded-full bg-white border-2 border-[#cfc7e8]" />
                      <div className="text-[#111827]">{formatActivityText(a)}</div>
                      <div className="text-[11.5px] text-[#6b7280] mt-0.5">
                        {leadObj && (
                          <>
                            <Link
                              to={`/leads/${leadObj._id}`}
                              className="text-[#2c1f5e] font-medium hover:underline"
                            >
                              {leadObj.name}
                            </Link>
                            {' · '}
                          </>
                        )}
                        {formatDateTime(a.createdAt)}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardBody>
        </Card>
      </div>
    </AppLayout>
  );
}
