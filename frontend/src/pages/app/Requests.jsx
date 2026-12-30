import { useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { FileText, Paperclip, Trash2, Upload, X } from 'lucide-react';
import { api, prepareUpload } from '../../lib/api';
import { useLoad, useAction } from '../../lib/hooks';
import { useSession } from '../../lib/session';
import { pkr, day, when, size, initials } from '../../lib/format';
import { APPLICATION_STATUS, DOC_KINDS, DOC_MIMES, EDITABLE_APPLICATION, LIMITS, SCHEMES, isStaff, DOCS_REMOVABLE, RETENTION_DAYS } from '../../../../shared/rules';
import { DISTRICT_COORDS } from '../../../../shared/districts';
import { Confirm, Empty, Failed, Field, Filters, Loading, PageHead, Status } from '../../components/ui';

const keptFor = (days) => (days ? `Documents are deleted ${days} days after a request is closed.` : 'Documents are kept until they are removed.');

function Retention() {
  const { data, reload } = useLoad('/retention');
  const action = useAction();
  const [choice, setChoice] = useState(null);
  if (!data) return null;
  const save = async () => { if (await action.run(() => api('/retention', { method: 'PUT', body: { days: choice } }), 'Retention period saved')) { setChoice(null); reload(); } };
  return (
    <section className="panel">
      <h2>Document retention</h2>
      <Field label="Delete identity documents and papers" hint="Counted from the day a request is approved, turned down or withdrawn. Deleted files cannot be restored.">{(id) => (
        <select id={id} value={choice ?? data.days} onChange={(e) => setChoice(Number(e.target.value))}>
          {RETENTION_DAYS.map((d) => <option key={d} value={d}>{d ? `${d} days after closing` : 'Never, keep them'}</option>)}
        </select>
      )}</Field>
      {choice !== null && choice !== data.days && (choice
        ? <Confirm label="Save" className="btn primary" question={`Files of requests closed more than ${choice} days ago are deleted now. Continue?`} onYes={save} />
        : <button type="button" className="btn primary" disabled={action.busy} onClick={save}>Save</button>)}
    </section>
  );
}

export function Requests() {
  const { user } = useSession();
  const staff = isStaff(user.role);
  const { data, error, reload } = useLoad(`/applications${staff ? '?scope=all' : ''}`);
  const [status, setStatus] = useState('');
  const [term, setTerm] = useState('');
  const rows = data?.applications.filter((a) => (!status || a.status === status) && `${a.reference} ${a.scheme} ${a.district} ${a.name}`.toLowerCase().includes(term.toLowerCase()));
  return (
    <>
      <PageHead title={staff ? 'Requests for help' : 'My requests for help'} actions={<Link to="/app/requests/new" className="btn primary">New request</Link>} />
      {user.role === 'admin' && <Retention />}
      {error && <Failed error={error} retry={reload} />}
      {!data && !error && <Loading />}
      {data && data.applications.length === 0 && (
        <Empty title="No requests yet" action={<Link to="/app/requests/new" className="btn primary">Apply for assistance</Link>}>
          {staff ? 'Requests from members will queue here.' : 'Tell us what you need and attach your documents. A reviewer reads every request.'}
        </Empty>
      )}
      {data?.applications.length > 0 && (
        <>
          <Filters label="Status" value={status} onChange={setStatus} options={Object.entries(APPLICATION_STATUS)} count={(k) => data.applications.filter((a) => !k || a.status === k).length} />
          <div className="toolbar">
            <input type="search" aria-label="Search requests" placeholder="Search by reference, type, district or name" value={term} onChange={(e) => setTerm(e.target.value)} />
          </div>
          {rows.length === 0 ? <p className="muted">No request matches.</p> : (
            <ul className="list rows">
              {rows.map((a) => (
                <li key={a.id}><Link to={`/app/requests/${a.id}`}>
                  <span className="avatar" aria-hidden="true">{initials(staff ? a.name : a.scheme)}</span>
                  <span><strong>{a.scheme}</strong><small>{staff ? `${a.name}, ` : ''}{a.district}</small></span>
                  <span className="meta"><small>{a.reference}, {a.documents} {Number(a.documents) === 1 ? 'file' : 'files'}</small><small>{pkr(a.amount)}, {day(a.createdAt)}</small></span>
                  <Status value={a.status} />
                </Link></li>
              ))}
            </ul>
          )}
        </>
      )}
    </>
  );
}

const ACCEPT = DOC_MIMES.join(',');

function FilePick({ label, onPick, busy }) {
  const input = useRef(null);
  const [over, setOver] = useState(false);
  const take = (list) => list.length && onPick([...list]);
  return (
    <div className={`drop ${over ? 'over' : ''}`}
      onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files); }}>
      <Upload size={20} />
      <span>{label}</span>
      <small>PDF, JPG, PNG or WebP, up to 2 MB each</small>
      <button type="button" className="btn small" disabled={busy} onClick={() => input.current.click()}>Choose files</button>
      <input ref={input} type="file" hidden multiple accept={ACCEPT} onChange={(e) => { take(e.target.files); e.target.value = ''; }} />
    </div>
  );
}

const uploadOne = async (id, file, kind) => api(`/applications/${id}/documents`, { method: 'POST', body: { kind, ...(await prepareUpload(file, LIMITS.docBytes)) } });

const STEPS = ['About you', 'Your request', 'Documents'];
const DISTRICT_NAMES = Object.keys(DISTRICT_COORDS).map((d) => d.replace(/\b\w/g, (c) => c.toUpperCase())).sort();

export function NewRequest() {
  const { user } = useSession();
  const navigate = useNavigate();
  const action = useAction();
  const { data: retention } = useLoad('/retention');
  const [step, setStep] = useState(0);
  const [files, setFiles] = useState([]);
  const [form, setForm] = useState({ name: user.name, email: user.email, phone: user.phone, cnic: '', address: '', district: '', scheme: SCHEMES[0], amount: '', household: '', monthlyIncome: '', description: '' });
  const bind = (k) => ({ value: form[k], onChange: (e) => setForm((f) => ({ ...f, [k]: e.target.value })) });
  const cnic = (e) => {
    const d = e.target.value.replace(/\D/g, '').slice(0, 13);
    setForm((f) => ({ ...f, cnic: [d.slice(0, 5), d.slice(5, 12), d.slice(12)].filter(Boolean).join('-') }));
  };
  const add = (kind) => (list) => setFiles((f) => [...f, ...list.map((file) => ({ file, kind }))].slice(0, LIMITS.docsPerApplication));

  const submit = async (e) => {
    e.preventDefault();
    if (step < 2) { setStep(step + 1); return; }
    await action.run(async () => {
      const { id } = await api('/applications', { method: 'POST', body: form });
      const failed = [];
      for (const { file, kind } of files) await uploadOne(id, file, kind).catch((err) => failed.push(`${file.name}: ${err.message}`));
      navigate(`/app/requests/${id}`, { replace: true, state: { failed } });
    }, 'Your request was submitted');
  };

  return (
    <>
      <PageHead title="Apply for assistance" back={['/app/requests', 'Requests']}>Your details and documents are seen only by you and the reviewers.</PageHead>
      <ol className="stepper">{STEPS.map((s, i) => <li key={s} className={i === step ? 'on' : i < step ? 'done' : ''}><b>{i + 1}</b> {s}</li>)}</ol>
      <form className="panel form-wide" onSubmit={submit} key={step}>
        {step === 0 && (
          <div className="two">
            <Field label="Full name">{(id) => <input id={id} required minLength="2" maxLength="80" {...bind('name')} />}</Field>
            <Field label="CNIC" hint="13 digits, for example 12345-1234567-1">{(id) => <input id={id} required inputMode="numeric" pattern="\d{5}-\d{7}-\d" value={form.cnic} onChange={cnic} />}</Field>
            <Field label="Email">{(id) => <input id={id} type="email" required {...bind('email')} />}</Field>
            <Field label="Phone">{(id) => <input id={id} required minLength="7" maxLength="30" pattern="[+0-9][0-9 \-]+" {...bind('phone')} />}</Field>
            <Field label="Address">{(id) => <input id={id} required minLength="5" maxLength="200" {...bind('address')} />}</Field>
            <Field label="District">{(id) => (<><input id={id} required list="districts" maxLength="60" {...bind('district')} /><datalist id="districts">{DISTRICT_NAMES.map((d) => <option key={d} value={d} />)}</datalist></>)}</Field>
          </div>
        )}
        {step === 1 && (
          <>
            <div className="two">
              <Field label="Type of help">{(id) => <select id={id} {...bind('scheme')}>{SCHEMES.map((s) => <option key={s}>{s}</option>)}</select>}</Field>
              <Field label="Amount needed (PKR)">{(id) => <input id={id} type="number" required min="1" max="10000000" {...bind('amount')} />}</Field>
              <Field label="People in your household">{(id) => <input id={id} type="number" required min="1" max="40" {...bind('household')} />}</Field>
              <Field label="Household income per month (PKR)">{(id) => <input id={id} type="number" required min="0" max="10000000" {...bind('monthlyIncome')} />}</Field>
            </div>
            <Field label="Describe your situation" hint={`At least 30 characters. ${form.description.length}/2000`}>{(id) => <textarea id={id} rows="6" required minLength="30" maxLength="2000" {...bind('description')} />}</Field>
          </>
        )}
        {step === 2 && (
          <>
            {retention && <p className="muted small-text">Your files are seen only by you and the reviewers. {keptFor(retention.days)}</p>}
            <div className="two">
              <FilePick label="CNIC copy (front and back)" onPick={add('cnic')} />
              <FilePick label="Supporting papers" onPick={add('other')} />
            </div>
            {files.length === 0 ? <p className="note warn">You can submit without documents, but a reviewer will usually ask for them.</p> : (
              <ul className="list files">{files.map((f, i) => (
                <li key={`${f.file.name}${i}`}><Paperclip size={15} /><span><strong>{f.file.name}</strong><small>{DOC_KINDS[f.kind]}, {size(f.file.size)}</small></span>
                  <button type="button" className="icon-btn" aria-label={`Remove ${f.file.name}`} onClick={() => setFiles((x) => x.filter((_, n) => n !== i))}><X size={16} /></button></li>
              ))}</ul>
            )}
          </>
        )}
        {action.error && <p className="note error" role="alert">{action.error}</p>}
        <div className="row between">
          {step > 0 ? <button type="button" className="btn" onClick={() => setStep(step - 1)}>Back</button> : <span />}
          <button className="btn primary" disabled={action.busy}>{step < 2 ? 'Continue' : action.busy ? 'Submitting...' : 'Submit request'}</button>
        </div>
      </form>
    </>
  );
}

const KIND_TEXT = { removed: 'Documents deleted', submitted: 'Submitted', in_review: 'Review started', needs_info: 'More information asked for', approved: 'Approved', rejected: 'Not approved', reply: 'Applicant replied', document: 'Documents', note: 'Internal note', withdrawn: 'Withdrawn' };

export function RequestDetail() {
  const { id } = useParams();
  const { user } = useSession();
  const { data, error, reload } = useLoad(`/applications/${id}`);
  const { data: retention } = useLoad('/retention');
  const action = useAction();
  const [kind, setKind] = useState('cnic');
  const [reply, setReply] = useState('');
  const [comment, setComment] = useState('');
  const [note, setNote] = useState('');
  const failed = history.state?.usr?.failed;
  if (error) return <><PageHead title="Request" back={['/app/requests', 'Requests']} /><Failed error={error} retry={reload} /></>;
  if (!data) return <Loading rows={6} />;
  const { application: a, documents, history: events, mine } = data;
  const open = EDITABLE_APPLICATION.includes(a.status);
  const staff = isStaff(user.role) && !mine;
  const run = async (fn, done) => { const ok = await action.run(fn, done); reload(); return ok; };
  const post = (path, body) => api(`/applications/${a.id}/${path}`, { method: 'POST', body });
  const decide = async (status, done) => { if (await run(() => post('review', { status, comment, note }), done)) { setComment(''); setNote(''); } };

  return (
    <>
      <PageHead title={a.scheme} back={['/app/requests', 'Requests']}
        actions={mine && !['withdrawn', 'rejected'].includes(a.status) && <Confirm label="Withdraw request" question="Withdraw it?" onYes={() => run(() => post('withdraw'), 'Request withdrawn')} />}>
        {a.reference}, {pkr(a.amount)}, submitted {day(a.createdAt)}
      </PageHead>
      {failed?.length > 0 && <p className="note error" role="alert">Some files were not uploaded. {failed.join(' ')}</p>}
      <div className="row wrap"><Status value={a.status} />{a.comment && <p className="comment">{a.comment}</p>}</div>
      {a.status !== 'withdrawn' && (
        <ol className="progress" aria-label="Where this request is">
          {['Submitted', 'In review', a.status === 'rejected' ? 'Not approved' : 'Approved'].map((label, i) => {
            const at = { pending: 0, in_review: 1, needs_info: 1, approved: 2, rejected: 2 }[a.status];
            return <li key={label} className={`${i <= at ? 'on' : ''} ${i === 2 && a.status === 'rejected' ? 'no' : ''}`}><b>{i + 1}</b>{label}</li>;
          })}
        </ol>
      )}
      <div className="grid-2">
        <div>
          <section className="panel">
            <h2>Details</h2>
            <dl className="facts">
              {[['Name', a.name], ['CNIC', a.cnic], ['Phone', a.phone], ['Email', a.email], ['Address', `${a.address}, ${a.district}`], ['Household', `${a.household} ${a.household === 1 ? 'person' : 'people'}`], ['Monthly income', pkr(a.monthlyIncome)]].map(([k, val]) => <div key={k}><dt>{k}</dt><dd>{val}</dd></div>)}
            </dl>
            <p className="pre">{a.description}</p>
          </section>
          <section className="panel">
            <h2>Documents</h2>
            {retention && <p className="muted small-text">{keptFor(retention.days)}</p>}
            {documents.length === 0 && <p className="muted">No documents attached.</p>}
            <ul className="list files">
              {documents.map((d) => (
                <li key={d.id}><FileText size={16} />
                  <span><a href={`/api/documents/${d.id}`} target="_blank" rel="noreferrer"><strong>{d.filename}</strong></a><small>{DOC_KINDS[d.kind]}, {size(d.size)}, {day(d.at)}</small></span>
                  {mine && DOCS_REMOVABLE.includes(a.status) && <button type="button" className="icon-btn" aria-label={`Delete ${d.filename}`} onClick={() => run(() => api(`/documents/${d.id}`, { method: 'DELETE' }), 'Document removed')}><Trash2 size={16} /></button>}
                </li>
              ))}
            </ul>
            {mine && open && documents.length < LIMITS.docsPerApplication && (
              <>
                <Field label="Type of document">{(fid) => <select id={fid} value={kind} onChange={(e) => setKind(e.target.value)}>{Object.entries(DOC_KINDS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>}</Field>
                <FilePick label={action.busy ? 'Uploading...' : 'Add a document'} busy={action.busy}
                  onPick={(list) => run(async () => { for (const file of list) await uploadOne(a.id, file, kind); }, 'Uploaded')} />
              </>
            )}
          </section>
        </div>
        <div>
          {staff && a.status !== 'withdrawn' && (
            <section className="panel">
              <h2>Review</h2>
              <Field label="Message to the applicant" hint="Required when asking for more information or not approving.">{(fid) => <textarea id={fid} rows="3" maxLength="1000" value={comment} onChange={(e) => setComment(e.target.value)} />}</Field>
              <Field label="Internal note (the applicant cannot see it)">{(fid) => <textarea id={fid} rows="2" maxLength="1000" value={note} onChange={(e) => setNote(e.target.value)} />}</Field>
              <div className="row wrap">
                <button type="button" className="btn primary" disabled={action.busy} onClick={() => decide('approved', 'Request approved')}>Approve</button>
                <button type="button" className="btn" disabled={action.busy} onClick={() => decide('needs_info', 'Applicant asked for more')}>Ask for more</button>
                <button type="button" className="btn" disabled={action.busy} onClick={() => decide('in_review', 'Marked in review')}>In review</button>
                <button type="button" className="btn danger" disabled={action.busy} onClick={() => decide('rejected', 'Request not approved')}>Do not approve</button>
                <button type="button" className="btn quiet" disabled={action.busy || !note} onClick={async () => { if (await run(() => post('review', { note }), 'Note saved')) setNote(''); }}>Save note only</button>
              </div>
              <p className="muted small-text">Approving lists the district, type of help and amount on the public appeals page.</p>
            </section>
          )}
          <section className="panel">
            <h2>History</h2>
            <ol className="timeline">
              {events.map((e, i) => (
                <li key={i} className={e.internal ? 'internal' : ''}>
                  <strong>{KIND_TEXT[e.kind] || e.kind}</strong>
                  <small>{e.actor || 'Former member'}, {when(e.at)}</small>
                  {e.text && <p>{e.text}</p>}
                </li>
              ))}
            </ol>
            {mine && open && (
              <form onSubmit={async (e) => { e.preventDefault(); if (await run(() => post('reply', { message: reply }), 'Sent to the reviewers')) setReply(''); }}>
                <label htmlFor="reply">Message the reviewers</label>
                <textarea id="reply" rows="3" required maxLength="1000" value={reply} onChange={(e) => setReply(e.target.value)} />
                <button className="btn primary" disabled={action.busy}>Send</button>
              </form>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
