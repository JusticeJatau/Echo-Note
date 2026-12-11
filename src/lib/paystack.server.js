const PAYSTACK_API = "https://api.paystack.co";

export function getPaystackPlan(interval) {
  const plans = {
    monthly: { interval: "monthly", amount: 150000, planCode: process.env["PAYSTACK_PRO_MONTHLY_PLAN_CODE"] },
    annually: { interval: "annually", amount: 1500000, planCode: process.env["PAYSTACK_PRO_ANNUAL_PLAN_CODE"] },
  };
  const plan = plans[interval];
  if (!plan) throw new Error("Choose monthly or annually.");
  if (!plan.planCode) throw new Error(`Missing Paystack ${interval} plan code.`);
  return plan;
}

export async function paystackRequest(path, init = {}) {
  const secret = process.env["PAYSTACK_SECRET_KEY"];
  if (!secret) throw new Error("Missing PAYSTACK_SECRET_KEY.");
  const response = await fetch(`${PAYSTACK_API}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json", ...init.headers },
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload?.status) throw new Error(payload?.message || `Paystack request failed (${response.status}).`);
  return payload.data;
}

function metadataOf(data) {
  if (data?.metadata && typeof data.metadata === "object") return data.metadata;
  if (typeof data?.metadata === "string" && data.metadata) {
    try { return JSON.parse(data.metadata); } catch { return {}; }
  }
  return {};
}

function subscriptionCodeOf(data) {
  return typeof data?.subscription === "string" ? data.subscription : data?.subscription?.subscription_code ?? data?.subscription_code ?? null;
}

function customerCodeOf(data) {
  return typeof data?.customer === "string" ? data.customer : data?.customer?.customer_code ?? data?.customer_code ?? null;
}

export async function findPaystackSubscription(customerCode, planCode = null) {
  if (!customerCode) return null;
  const subscriptions = await paystackRequest(`/subscription?customer=${encodeURIComponent(customerCode)}`);
  const candidates = Array.isArray(subscriptions) ? subscriptions : subscriptions?.data ?? [];
  const usable = candidates.filter((item) => !["cancelled", "complete"].includes(item?.status));
  return usable.find((item) => {
    const itemPlanCode = typeof item?.plan === "string" ? item.plan : item?.plan?.plan_code;
    return !planCode || itemPlanCode === planCode;
  }) ?? usable[0] ?? null;
}

export function subscriptionFromStoredEvents(events, accountEmail, knownCustomerCode = null) {
  const normalizedEmail = String(accountEmail ?? "").trim().toLowerCase();
  for (const row of events ?? []) {
    const data = row?.payload?.data ?? {};
    const customer = data?.customer;
    const email = String(customer?.email ?? data?.email ?? "").trim().toLowerCase();
    const customerCode = typeof customer === "string" ? customer : customer?.customer_code ?? data?.customer_code ?? null;
    const matches = (normalizedEmail && email === normalizedEmail) || (knownCustomerCode && customerCode === knownCustomerCode);
    if (matches && data?.subscription_code) {
      return { subscriptionCode: data.subscription_code, customerCode, emailToken: data.email_token ?? null };
    }
  }
  return null;
}

function periodEnd(paidAt, interval, suggestedDate) {
  const suggested = suggestedDate ? new Date(suggestedDate) : null;
  if (suggested && !Number.isNaN(suggested.getTime()) && suggested > new Date(paidAt)) return suggested.toISOString();
  const end = new Date(paidAt);
  if (interval === "annually") end.setUTCFullYear(end.getUTCFullYear() + 1);
  else end.setUTCMonth(end.getUTCMonth() + 1);
  return end.toISOString();
}

export async function applySuccessfulTransaction(data) {
  if (data?.status !== "success") throw new Error("Transaction is not successful.");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const reference = data.reference;
  if (!reference) throw new Error("Paystack transaction has no reference.");
  const metadata = metadataOf(data);
  let subscriptionCode = subscriptionCodeOf(data);
  const customerCode = customerCodeOf(data);

  const { data: payment } = await supabaseAdmin.from("payment_transactions").select("*").eq("reference", reference).maybeSingle();
  let subscription = null;
  if (!payment && (subscriptionCode || customerCode)) {
    let query = supabaseAdmin.from("subscriptions").select("*");
    query = subscriptionCode ? query.eq("provider_subscription_id", subscriptionCode) : query.eq("provider_customer_code", customerCode);
    const result = await query.maybeSingle();
    subscription = result.data;
  }

  const userId = payment?.user_id ?? subscription?.user_id ?? metadata.user_id;
  const interval = payment?.interval ?? subscription?.billing_interval ?? metadata.interval;
  if (!userId || !interval) throw new Error("Could not match this Paystack charge to an EchoNotes account.");
  const plan = getPaystackPlan(interval);
  if (data.currency !== "NGN" || Number(data.amount) !== plan.amount) throw new Error("Paystack amount or currency does not match the selected EchoNotes plan.");

  // Paystack can deliver subscription.create before charge.success, and the
  // charge payload does not always contain the new subscription code. Resolve
  // it from Paystack so subscription management never depends on event order.
  if (!subscriptionCode && customerCode) {
    try {
      const matching = await findPaystackSubscription(customerCode, plan.planCode);
      subscriptionCode = matching?.subscription_code ?? null;
    } catch (error) {
      console.warn("Could not resolve Paystack subscription from charge", error);
    }
  }
  const paidAt = data.paid_at ?? data.paidAt ?? new Date().toISOString();
  const nextPayment = data?.subscription?.next_payment_date ?? null;

  const { error: paymentError } = await supabaseAdmin.from("payment_transactions").upsert({
    user_id: userId,
    reference,
    interval,
    amount_kobo: Number(data.amount),
    currency: data.currency,
    status: "success",
    provider_transaction_id: data.id == null ? null : String(data.id),
    paid_at: paidAt,
    raw_response: data,
  }, { onConflict: "reference" });
  if (paymentError) throw paymentError;

  const { error: subscriptionError } = await supabaseAdmin.from("subscriptions").upsert({
    user_id: userId,
    plan: "pro",
    status: "active",
    provider: "paystack",
    provider_customer_id: customerCode,
    provider_customer_code: customerCode,
    provider_subscription_id: subscriptionCode,
    billing_interval: interval,
    current_period_start: paidAt,
    current_period_end: periodEnd(paidAt, interval, nextPayment),
  }, { onConflict: "user_id" });
  if (subscriptionError) throw subscriptionError;
  return { userId, interval, reference };
}

export async function initializePaystackCheckout({ userId, email, interval, callbackUrl }) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const plan = getPaystackPlan(interval);
  if (!email) throw new Error("Your account has no billing email.");

  const { data: currentSubscription } = await supabaseAdmin
    .from("subscriptions")
    .select("plan,status,current_period_end")
    .eq("user_id", userId)
    .maybeSingle();
  const stillPaid = currentSubscription?.current_period_end && new Date(currentSubscription.current_period_end).getTime() > Date.now();
  if (currentSubscription?.plan === "pro" && (currentSubscription.status === "active" || stillPaid)) {
    throw new Error("This account already has an active Pro plan. Manage it from Billing settings.");
  }

  const reference = `ECHONOTES-${Date.now()}-${crypto.randomUUID()}`;
  const { error } = await supabaseAdmin.from("payment_transactions").insert({
    user_id: userId,
    reference,
    interval,
    amount_kobo: plan.amount,
  });
  if (error) throw error;

  try {
    const checkout = await paystackRequest("/transaction/initialize", {
      method: "POST",
      body: JSON.stringify({
        email,
        amount: plan.amount,
        plan: plan.planCode,
        reference,
        callback_url: callbackUrl,
        metadata: JSON.stringify({ user_id: userId, interval, product: "echonotes_pro" }),
      }),
    });
    return { authorizationUrl: checkout.authorization_url, reference };
  } catch (error) {
    await supabaseAdmin.from("payment_transactions").update({ status: "failed" }).eq("reference", reference);
    throw error;
  }
}

export async function verifyPaystackCheckout({ userId, reference }) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: pending, error } = await supabaseAdmin
    .from("payment_transactions")
    .select("user_id")
    .eq("reference", reference)
    .single();
  if (error || pending.user_id !== userId) throw new Error("This payment reference does not belong to your account.");
  const transaction = await paystackRequest(`/transaction/verify/${encodeURIComponent(reference)}`);
  const result = await applySuccessfulTransaction(transaction);
  if (result.userId !== userId) throw new Error("This payment belongs to another account.");
  return { ok: true, plan: "pro" };
}

export async function getPaystackManagementLink({ userId, email }) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("subscriptions")
    .select("provider_subscription_id,provider_customer_code,billing_interval")
    .eq("user_id", userId)
    .single();
  if (error) throw error;

  let subscriptionCode = data?.provider_subscription_id;
  let customerCode = data?.provider_customer_code;
  let interval = data?.billing_interval;

  if (!subscriptionCode) {
    const { data: events, error: eventError } = await supabaseAdmin
      .from("billing_events")
      .select("payload")
      .eq("event_type", "subscription.create")
      .order("processed_at", { ascending: false })
      .limit(100);
    if (eventError) throw eventError;
    const recovered = subscriptionFromStoredEvents(events, email, customerCode);
    if (recovered) {
      customerCode ??= recovered.customerCode;
      subscriptionCode = recovered.subscriptionCode;
      const { error: updateError } = await supabaseAdmin.from("subscriptions").update({
        provider_subscription_id: subscriptionCode,
        provider_customer_id: customerCode,
        provider_customer_code: customerCode,
        provider_email_token: recovered.emailToken,
      }).eq("user_id", userId);
      if (updateError) throw updateError;
    }
  }

  if (!subscriptionCode) {
    const { data: payment, error: paymentError } = await supabaseAdmin
      .from("payment_transactions")
      .select("interval,raw_response")
      .eq("user_id", userId)
      .eq("status", "success")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (paymentError) throw paymentError;
    interval ??= payment?.interval;
    const rawCustomer = payment?.raw_response?.customer;
    customerCode ??= typeof rawCustomer === "string" ? rawCustomer : rawCustomer?.customer_code ?? null;
    if (customerCode) {
      const planCode = interval ? getPaystackPlan(interval).planCode : null;
      const subscription = await findPaystackSubscription(customerCode, planCode);
      subscriptionCode = subscription?.subscription_code ?? null;
      if (subscriptionCode) {
        const { error: updateError } = await supabaseAdmin.from("subscriptions").update({
          provider_subscription_id: subscriptionCode,
          provider_customer_id: customerCode,
          provider_customer_code: customerCode,
          provider_email_token: subscription?.email_token ?? null,
        }).eq("user_id", userId);
        if (updateError) throw updateError;
      }
    }
  }

  if (!subscriptionCode) throw new Error("No active Paystack subscription was found for this billing account.");
  const result = await paystackRequest(`/subscription/${encodeURIComponent(subscriptionCode)}/manage/link`);
  return { url: result.link };
}

export async function processPaystackEvent(event) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const data = event?.data ?? {};
  const identity = data.reference ?? data.invoice_code ?? data.subscription_code ?? data.id ?? data.created_at ?? "unknown";
  const eventKey = `${event.event}:${identity}`;
  const { data: existing } = await supabaseAdmin.from("billing_events").select("event_key").eq("event_key", eventKey).maybeSingle();
  if (existing) return;

  if (event.event === "charge.success") await applySuccessfulTransaction(data);
  if (event.event === "invoice.update" && data.paid && data.transaction?.status === "success") {
    await applySuccessfulTransaction({ ...data.transaction, paid_at: data.paid_at, customer: data.customer, subscription: data.subscription });
  }

  if (["subscription.create", "subscription.not_renew", "subscription.disable", "invoice.payment_failed"].includes(event.event)) {
    const subscriptionCode = subscriptionCodeOf(data);
    const customerCode = customerCodeOf(data);
    if (subscriptionCode || customerCode) {
      let query = supabaseAdmin.from("subscriptions").select("user_id,current_period_end");
      query = subscriptionCode ? query.eq("provider_subscription_id", subscriptionCode) : query.eq("provider_customer_code", customerCode);
      const { data: matched } = await query.maybeSingle();
      if (matched) {
        const status = event.event === "subscription.create" ? "active" : event.event === "subscription.not_renew" ? "cancelled" : event.event === "invoice.payment_failed" ? "past_due" : "expired";
        const update = { status, provider_subscription_id: subscriptionCode, provider_customer_code: customerCode };
        if (data.email_token) update.provider_email_token = data.email_token;
        if (data.next_payment_date) update.current_period_end = data.next_payment_date;
        const { error } = await supabaseAdmin.from("subscriptions").update(update).eq("user_id", matched.user_id);
        if (error) throw error;
      }
    }
  }

  const { error } = await supabaseAdmin.from("billing_events").insert({ event_key: eventKey, event_type: event.event, payload: event });
  if (error && error.code !== "23505") throw error;
}

export async function verifyPaystackSignature(rawBody, signature) {
  const secret = process.env["PAYSTACK_SECRET_KEY"];
  if (!secret || !signature) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-512" }, false, ["sign"]);
  const digest = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(rawBody));
  const hash = [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  if (hash.length !== signature.length) return false;
  let difference = 0;
  for (let index = 0; index < hash.length; index += 1) difference |= hash.charCodeAt(index) ^ signature.charCodeAt(index);
  return difference === 0;
}
