// Email Notification Service for BachelorBase
// Handles transactional email dispatches for roommate requests, acceptances, and rejections.

const API_BASE = import.meta.env.VITE_API_BASE_URL || "https://bachelorbase.com";
const HOSTINGER_SECRET = import.meta.env.VITE_HOSTINGER_UPLOAD_SECRET || "BachelorBase@990044";

/**
 * Base email dispatch helper
 */
export const sendEmail = async ({ to, subject, html, text = "" }) => {
  if (!to || (Array.isArray(to) && to.length === 0)) {
    console.warn("⚠️ sendEmail aborted: No recipient provided.");
    return false;
  }

  try {
    const res = await fetch(`${API_BASE}/api/send-email.php`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-ADMIN-SECRET-KEY": HOSTINGER_SECRET,
      },
      body: JSON.stringify({
        secret_key: HOSTINGER_SECRET,
        to,
        subject,
        html,
        text,
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      console.warn("⚠️ Email dispatch responded with status:", res.status, errText);
      return false;
    }

    const data = await res.json();
    console.log("✅ Email dispatched successfully:", data);
    return true;
  } catch (err) {
    console.warn("⚠️ Email dispatch network error (handled gracefully):", err);
    return false;
  }
};

/**
 * Reusable HTML Email Wrapper
 */
const renderEmailLayout = ({ title, preheader, contentHtml, ctaText, ctaUrl }) => {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #0f111a; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #f3f4f6;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #0f111a; padding: 30px 15px;">
    <tr>
      <td align="center">
        <!-- Main Card -->
        <table role="presentation" width="100%" style="max-width: 540px; background-color: #171926; border: 1px solid #282b3d; border-radius: 20px; overflow: hidden; box-shadow: 0 10px 30px rgba(0,0,0,0.5);">
          <!-- Header -->
          <tr>
            <td style="padding: 28px 30px 20px; background: linear-gradient(135deg, rgba(91,78,228,0.2) 0%, rgba(23,25,38,0) 100%); border-bottom: 1px solid #282b3d;">
              <table role="presentation" width="100%">
                <tr>
                  <td>
                    <div style="font-size: 20px; font-weight: 900; color: #5B4EE4; letter-spacing: -0.5px;">
                      Bachelor<span style="color: #ffffff;">Base</span>
                    </div>
                  </td>
                </tr>
              </table>
              <h1 style="margin: 18px 0 6px; font-size: 22px; font-weight: 800; color: #ffffff; line-height: 1.3;">
                ${title}
              </h1>
              ${preheader ? `<p style="margin: 0; font-size: 13px; color: #9ca3af; font-weight: 500;">${preheader}</p>` : ""}
            </td>
          </tr>

          <!-- Content Body -->
          <tr>
            <td style="padding: 26px 30px; font-size: 14px; line-height: 1.6; color: #d1d5db;">
              ${contentHtml}

              ${ctaText && ctaUrl ? `
              <div style="margin-top: 28px; text-align: center;">
                <a href="${ctaUrl}" style="display: inline-block; background-color: #5B4EE4; color: #ffffff; font-size: 14px; font-weight: 800; text-decoration: none; padding: 13px 30px; border-radius: 12px; box-shadow: 0 4px 14px rgba(91,78,228,0.4);">
                  ${ctaText} &rarr;
                </a>
              </div>
              ` : ""}
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding: 20px 30px; background-color: #121420; border-top: 1px solid #232636; text-align: center; font-size: 11px; color: #6b7280; line-height: 1.5;">
              <p style="margin: 0 0 6px;">Sent with &hearts; from <strong>BachelorBase</strong> &bull; Student & Bachelor Housing Platform</p>
              <p style="margin: 0;">You received this email because of activity on your BachelorBase account.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();
};

/**
 * 1. Notify both users when a request is sent
 */
export const notifyRequestSent = async ({
  requesterEmail,
  requesterName,
  hostEmail,
  hostName,
  listingTitle,
  roommateCode,
  introMessage,
  isGroup = false,
}) => {
  const siteUrl = typeof window !== "undefined" ? window.location.origin : "https://bachelorbase.com";
  const profileUrl = `${siteUrl}/profile`;

  // A. Email to Requester (Confirmation)
  if (requesterEmail) {
    const requesterHtml = renderEmailLayout({
      title: "Your Roommate Request is Sent!",
      preheader: `For: ${listingTitle}`,
      contentHtml: `
        <p>Hi <strong>${requesterName || "there"}</strong>,</p>
        <p>Your request to connect for <strong>${listingTitle}</strong> has been successfully sent to the host (<strong>${hostName || "Host"}</strong>).</p>

        <div style="margin: 20px 0; padding: 16px 20px; background-color: #1a1c2b; border: 1px solid #2e3247; border-radius: 14px;">
          <div style="font-size: 11px; font-weight: 700; color: #9ca3af; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 6px;">
            Your Unique Group Code
          </div>
          <div style="font-size: 20px; font-weight: 900; color: #5B4EE4; font-family: monospace; letter-spacing: 1px;">
            ${roommateCode || "RM-XXXXXX"}
          </div>
          <p style="margin: 8px 0 0; font-size: 12px; color: #9ca3af; line-height: 1.4;">
            Moving in with friends? Share this code with them so they can enter it when requesting this same flatmate spot to apply together as a group!
          </p>
        </div>

        ${introMessage ? `
        <div style="margin: 16px 0; padding: 12px 16px; background-color: #131522; border-left: 3px solid #5B4EE4; border-radius: 6px; font-size: 13px; font-style: italic; color: #9ca3af;">
          "${introMessage}"
        </div>
        ` : ""}

        <p>You will receive an email update as soon as the host accepts or responds to your request.</p>
      `,
      ctaText: "View Your Requests",
      ctaUrl: profileUrl,
    });

    await sendEmail({
      to: requesterEmail,
      subject: `Roommate Connection Request Sent • ${listingTitle}`,
      html: requesterHtml,
    });
  }

  // NOTE: Incoming request email to host has been intentionally removed
  // to avoid flooding the host's inbox, as hosts manage active requests via the dashboard.
};

/**
 * 2. Notify requester(s) when host accepts
 */
export const notifyRequestAccepted = async ({
  requesterEmails,
  hostName,
  hostPhone,
  listingTitle,
  roommateCode,
  isGroup = false,
}) => {
  if (!requesterEmails) return;
  const emails = Array.isArray(requesterEmails) ? requesterEmails : [requesterEmails];
  if (emails.length === 0) return;

  const siteUrl = typeof window !== "undefined" ? window.location.origin : "https://bachelorbase.com";
  const profileUrl = `${siteUrl}/profile`;

  const acceptHtml = renderEmailLayout({
    title: "Connection Request Accepted!",
    preheader: `Good news for: ${listingTitle}`,
    contentHtml: `
      <div style="text-align: center; margin-bottom: 20px;">
        <span style="display: inline-block; padding: 6px 16px; border-radius: 20px; background-color: rgba(16,185,129,0.15); border: 1px solid rgba(16,185,129,0.3); color: #34d399; font-weight: 800; font-size: 12px; text-transform: uppercase; letter-spacing: 0.5px;">
          &#10003; Request Accepted
        </span>
      </div>

      <p>Congratulations! <strong>${hostName || "The host"}</strong> has accepted your connection request for <strong>${listingTitle}</strong>.</p>
      
      ${isGroup ? `
      <p style="font-size: 13px; color: #a5b4fc; font-weight: 600;">
        Your group move-in request (${roommateCode}) has been accepted together!
      </p>
      ` : ""}

      <!-- Contact Card -->
      <div style="margin: 22px 0; padding: 18px 20px; background-color: #1a1c2b; border: 1px solid rgba(16,185,129,0.3); border-radius: 14px;">
        <div style="font-size: 11px; font-weight: 700; color: #34d399; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 8px;">
          Unlocked Host Contact Details
        </div>
        <div style="font-size: 16px; font-weight: 800; color: #ffffff; margin-bottom: 4px;">
          Host: ${hostName || "Flatmate Lister"}
        </div>
        ${hostPhone ? `
        <div style="font-size: 15px; font-weight: 700; color: #34d399; font-family: monospace;">
          Phone: ${hostPhone}
        </div>
        ` : `
        <div style="font-size: 13px; color: #9ca3af;">
          Check your profile to view host contact details directly.
        </div>
        `}
      </div>

      <p>You can now reach out to schedule a visit, discuss move-in details, and finalize your stay!</p>
    `,
    ctaText: "View Unlocked Contacts on Profile",
    ctaUrl: profileUrl,
  });

  await sendEmail({
    to: emails,
    subject: `Connection Request Accepted! • ${listingTitle}`,
    html: acceptHtml,
  });
};

/**
 * 3. Notify requester(s) when host declines (with reason)
 */
export const notifyRequestDeclined = async ({
  requesterEmails,
  hostName,
  listingTitle,
  reason,
  isGroup = false,
}) => {
  if (!requesterEmails) return;
  const emails = Array.isArray(requesterEmails) ? requesterEmails : [requesterEmails];
  if (emails.length === 0) return;

  const siteUrl = typeof window !== "undefined" ? window.location.origin : "https://bachelorbase.com";
  const accommodationsUrl = `${siteUrl}/?tab=pg`;

  const declineHtml = renderEmailLayout({
    title: "Connection Request Update",
    preheader: `Update regarding: ${listingTitle}`,
    contentHtml: `
      <p>Hi there,</p>
      <p>Thank you for your interest in <strong>${listingTitle}</strong>.</p>
      <p>The host, <strong>${hostName || "The flatmate"}</strong>, was unable to accept your connection request at this time.</p>

      ${reason ? `
      <!-- Reason Box -->
      <div style="margin: 20px 0; padding: 16px 20px; background-color: #1a1c2b; border-left: 4px solid #ef4444; border-radius: 10px;">
        <span style="font-size: 11px; font-weight: 800; color: #f87171; text-transform: uppercase; letter-spacing: 0.5px;">
          Reason from Host:
        </span>
        <p style="margin: 6px 0 0; font-size: 13px; font-weight: 500; color: #e5e7eb; font-style: italic;">
          "${reason}"
        </p>
      </div>
      ` : ""}

      <p style="margin-top: 20px; font-size: 13px; color: #9ca3af; line-height: 1.5;">
        Don't worry! New verified flatmate spots and student accommodations are added every day on BachelorBase. Explore other great places that match your lifestyle.
      </p>
    `,
    ctaText: "Discover Other Flatmates & Spots",
    ctaUrl: accommodationsUrl,
  });

  await sendEmail({
    to: emails,
    subject: `Update on your Connection Request • ${listingTitle}`,
    html: declineHtml,
  });
};
