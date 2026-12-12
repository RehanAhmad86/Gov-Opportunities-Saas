module.exports=[53040,e=>{"use strict";var t=e.i(64328),a=e.i(43354),i=e.i(91180),r=e.i(76861),o=e.i(65378),n=e.i(70194),d=e.i(78602);function p(e){return e.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}async function s(e){if(e.input.companyWebsite.trim().length>0)return{id:"ignored",ignoredAsSpam:!0};await (0,r.f)();let s=await (0,a.I)({key:`public_feedback:${e.ipHash}`,maxAttempts:6,windowMs:36e5});if(!s.allowed)throw new i.W(`Too many messages submitted from your network. Try again in ${s.retryAfterSeconds}s.`,429);let l=String((await n.m.create({name:e.input.name,email:e.input.email,topic:e.input.topic,stateCode:e.input.stateCode,message:e.input.message,userId:e.userId?new t.Types.ObjectId(e.userId):null,ipHash:e.ipHash,status:"new"}))._id),c=(0,d.A)(),m=e.input.stateCode||"All / Federal",u=p(e.input.name),g=p(e.input.email),f=p(m),y=p(e.input.message).replace(/\n/g,"<br />");await (0,d.M)({to:c,replyTo:e.input.email,subject:`[GrabGrant Contact] ${e.input.topic} — ${e.input.name}`,text:["New GrabGrant Contact & Data Correction Message",`Reference ID: ${l}`,`From: ${e.input.name} <${e.input.email}>`,`Topic: ${e.input.topic}`,`State / DC: ${m}`,"\nMessage:",e.input.message].join("\n"),html:(0,d.K)({eyebrow:"Contact & Data Correction",heading:e.input.topic,bodyHtml:`<table style="width:100%;border-collapse:collapse;margin-bottom:16px;font-size:13px;">
        <tr><td style="padding:4px 0;color:#6e5a49;width:120px;">Reference ID:</td><td style="padding:4px 0;font-family:monospace;color:#1f140e;">${l}</td></tr>
        <tr><td style="padding:4px 0;color:#6e5a49;">Sender:</td><td style="padding:4px 0;font-weight:600;color:#1f140e;">${u} &lt;${g}&gt;</td></tr>
        <tr><td style="padding:4px 0;color:#6e5a49;">State / Scope:</td><td style="padding:4px 0;color:#1f140e;">${f}</td></tr>
      </table>
      <div style="border-radius:12px;border:1px solid #efe5d7;background:#faf6f0;padding:14px 16px;color:#1f140e;">
        ${y}
      </div>`,footerHtml:`Reply directly to this email to respond to ${u} (${g}).`})});let b="https://grabgrant.com".trim(),x=b?b.replace(/\/$/,""):o.l,w=p(e.input.topic);return(0,d.M)({to:e.input.email,replyTo:c,subject:`We received your GrabGrant inquiry (${e.input.topic})`,text:`Hi ${e.input.name},

Thanks for reaching out to GrabGrant. We received your message and logged it for review.

Reference ID: ${l}
Topic: ${e.input.topic}
State / Scope: ${m}

If you need to add details, simply reply to this email or write to ${c}.

Browse open grants: ${x}/grants/finder`,html:(0,d.K)({eyebrow:"Contact Receipt",heading:"We Received Your Message",bodyHtml:`<p style="margin:0 0 14px;">Hi ${u},</p>
      <p style="margin:0 0 16px;">Thanks for contacting GrabGrant. Our team received your submission and logged it for review.</p>
      <table style="width:100%;border-collapse:collapse;margin-bottom:18px;font-size:13px;background:#faf6f0;border:1px solid #efe5d7;border-radius:12px;">
        <tr><td style="padding:8px 12px;color:#6e5a49;width:120px;">Reference ID:</td><td style="padding:8px 12px;font-family:monospace;color:#1f140e;">${l}</td></tr>
        <tr><td style="padding:8px 12px;color:#6e5a49;">Topic:</td><td style="padding:8px 12px;font-weight:600;color:#1f140e;">${w}</td></tr>
        <tr><td style="padding:8px 12px;color:#6e5a49;">State / Scope:</td><td style="padding:8px 12px;color:#1f140e;">${f}</td></tr>
      </table>
      <p style="margin:0;"><a href="${p(x)}/grants/finder" style="display:inline-block;background-color:#5c371d;color:#ffffff;text-decoration:none;font-weight:600;font-size:13px;padding:10px 20px;border-radius:9999px;">Browse Aid &amp; Grant Matcher</a></p>`})}).catch(e=>console.error("[publicFeedback] visitor receipt email failed:",e)),{id:l,ignoredAsSpam:!1}}async function l(e=60){return await (0,r.f)(),(await n.m.find({}).sort({createdAt:-1}).limit(e).lean()).map(e=>({id:String(e._id),name:e.name,email:e.email,topic:e.topic,stateCode:e.stateCode||"",message:e.message,status:e.status,createdAt:new Date(e.createdAt).toISOString()}))}async function c(e){if(!t.Types.ObjectId.isValid(e.id))throw new i.W("Invalid feedback id.",400);await (0,r.f)();let a=await n.m.findOneAndUpdate({_id:e.id},{$set:{status:e.status,reviewedByAdminId:new t.Types.ObjectId(e.adminUserId)}},{returnDocument:"after"}).lean();if(!a)throw new i.W("Feedback record not found.",404);return{id:String(a._id),name:a.name,email:a.email,topic:a.topic,stateCode:a.stateCode||"",message:a.message,status:a.status,createdAt:new Date(a.createdAt).toISOString()}}e.s(["h",0,l,"X",0,s,"i",0,c])}];

//# sourceMappingURL=src_services_concierge_public-feedback_service_ts_1h-tm-89l2dlm._.js.map