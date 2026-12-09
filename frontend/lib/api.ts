const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';
const API_ORIGIN = API_BASE.replace(/\/api\/?$/, '');

export function resolveMediaUrl(url?: string | null): string | null {
  if (!url) return null;
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('blob:')) {
    return url;
  }
  return `${API_ORIGIN}${url.startsWith('/') ? '' : '/'}${url}`;
}

async function request(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const isFormData =
    typeof FormData !== 'undefined' && init?.body instanceof FormData;

  const res = await fetch(typeof input === 'string' ? `${API_BASE}${input}` : input, {
    credentials: 'include',
    ...init,
    headers: {
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...(init?.headers ?? {}),
    },
  });

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    const err = new Error(
      errBody.message ?? `Permintaan gagal (${res.status})`,
    );
    (err as any).status = res.status;
    (err as any).body = errBody;
    throw err;
  }

  return res;
}

export async function getJson<T>(path: string): Promise<T> {
  const res = await request(path, { method: 'GET', cache: 'no-store' });
  return (await res.json()) as T;
}

export async function postJson<T>(path: string, body: unknown): Promise<T> {
  const res = await request(path, {
    method: 'POST',
    body: JSON.stringify(body),
  });
  return (await res.json()) as T;
}

export async function patchJson<T>(path: string, body: unknown): Promise<T> {
  const res = await request(path, {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
  return (await res.json()) as T;
}

export async function postFormData<T>(
  path: string,
  formData: FormData,
): Promise<T> {
  const res = await request(path, {
    method: 'POST',
    body: formData,
  });
  return (await res.json()) as T;
}

export async function getSellerProfile() {
  return getJson<{
    id: number;
    storeName: string;
    slug: string;
    avatarUrl?: string | null;
    status: string;
    verifiedBadge: boolean;
    verifyMethod: string | null;
    bankName: string | null;
    bankAccountNumber: string | null;
    bankAccountName: string | null;
    balanceHeld: number;
    balanceAvailable: number;
    rejectNote: string | null;
    user: { id: number; name: string; email: string };
  }>('/seller/me');
}

export async function uploadSellerAvatar(file: File) {
  const fd = new FormData();
  fd.append('avatar', file);
  return postFormData<{ id: number; avatarUrl: string }>('/seller/avatar', fd);
}

export async function getSellerVerificationBody() {
  return getJson<{
    seller: {
      id: number;
      storeName: string;
      status: string;
      verifiedBadge: boolean;
      verifyMethod: string | null;
      bankName: string | null;
      bankAccountNumber: string | null;
      bankAccountName: string | null;
      rejectNote: string | null;
    };
  }>('/seller/verification');
}

export async function submitSellerVerification(payload: {
  verifyMethod: 'KTP' | 'REKENING';
  idNumber?: string;
  bankName?: string;
  bankAccountNumber?: string;
  bankAccountName?: string;
  ktpImage?: File;
}) {
  const fd = new FormData();
  fd.append('verifyMethod', payload.verifyMethod);
  if (payload.idNumber) fd.append('idNumber', payload.idNumber);
  if (payload.bankName) fd.append('bankName', payload.bankName);
  if (payload.bankAccountNumber)
    fd.append('bankAccountNumber', payload.bankAccountNumber);
  if (payload.bankAccountName) fd.append('bankAccountName', payload.bankAccountName);
  if (payload.ktpImage) fd.append('ktpImage', payload.ktpImage);

  return postFormData<{
    id: number;
    storeName: string;
    status: string;
    verifiedBadge: boolean;
  }>('/seller/verification', fd);
}

export async function deleteJson<T>(path: string): Promise<T> {
  const res = await request(path, { method: 'DELETE' });
  return (await res.json()) as T;
}

export type CategoryItem = {
  id: number;
  name: string;
  slug: string;
  type: 'MARKETPLACE' | 'TOPUP';
  platformCommissionPercent: string | number;
};

export type SellerVariantItem = {
  id: number;
  name: string;
  price: number;
  isActive: boolean;
  _count?: {
    stock: number;
  };
};

export type SellerProductItem = {
  id: number;
  sellerId: number;
  categoryId: number;
  name: string;
  slug: string;
  catalogKey: string;
  description: string;
  imageUrl?: string | null;
  warrantyDays: number;
  affiliateCommissionPercent: string | number;
  status: 'DRAFT' | 'ACTIVE' | 'HIDDEN' | 'REJECTED';
  ratingAvg: string | number;
  reviewCount: number;
  soldCount: number;
  createdAt: string;
  updatedAt: string;
  category: {
    id: number;
    name: string;
    slug: string;
  };
  variants: SellerVariantItem[];
};

export async function getCategories(type?: 'MARKETPLACE' | 'TOPUP') {
  const query = type ? `?type=${type}` : '';
  return getJson<CategoryItem[]>(`/categories${query}`);
}

export async function getSellerProducts(params?: {
  search?: string;
  status?: string;
  page?: number;
  take?: number;
}) {
  const searchParams = new URLSearchParams();
  if (params?.search) searchParams.set('search', params.search);
  if (params?.status) searchParams.set('status', params.status);
  if (params?.page) searchParams.set('page', String(params.page));
  if (params?.take) searchParams.set('take', String(params.take));
  const qs = searchParams.toString();

  return getJson<{
    items: SellerProductItem[];
    total: number;
    page: number;
    take: number;
  }>(`/seller/products${qs ? `?${qs}` : ''}`);
}

export async function getSellerProduct(id: number) {
  return getJson<SellerProductItem>(`/seller/products/${id}`);
}

export async function createSellerProduct(payload: {
  name: string;
  catalogKey: string;
  categoryId: number;
  description: string;
  warrantyDays?: number;
  affiliateCommissionPercent?: number;
  variants: { name: string; price: number }[];
}) {
  return postJson<SellerProductItem>('/seller/products', payload);
}

export async function updateSellerProduct(
  id: number,
  payload: {
    name?: string;
    catalogKey?: string;
    categoryId?: number;
    description?: string;
    warrantyDays?: number;
    affiliateCommissionPercent?: number;
    status?: 'DRAFT' | 'ACTIVE' | 'HIDDEN';
  },
) {
  return patchJson<SellerProductItem>(`/seller/products/${id}`, payload);
}

export async function publishSellerProduct(id: number) {
  return postJson<SellerProductItem>(`/seller/products/${id}/publish`, {});
}

export async function deleteSellerProduct(id: number) {
  return deleteJson<{ message: string }>(`/seller/products/${id}`);
}

export async function uploadSellerProductImage(productId: number, file: File) {
  const fd = new FormData();
  fd.append('image', file);
  return postFormData<{ id: number; imageUrl: string | null }>(
    `/seller/products/${productId}/image`,
    fd,
  );
}

export async function deleteSellerProductImage(productId: number) {
  return deleteJson<{ id: number; imageUrl: string | null }>(
    `/seller/products/${productId}/image`,
  );
}

export async function addSellerProductVariant(
  productId: number,
  payload: { name: string; price: number },
) {
  return postJson<SellerVariantItem>(
    `/seller/products/${productId}/variants`,
    payload,
  );
}

export async function updateSellerVariant(
  variantId: number,
  payload: { name?: string; price?: number; isActive?: boolean },
) {
  return patchJson<SellerVariantItem>(`/seller/variants/${variantId}`, payload);
}

export async function updateSellerProductVariant(
  productId: number,
  variantId: number,
  payload: { name?: string; price?: number; isActive?: boolean },
) {
  return patchJson<SellerVariantItem>(
    `/seller/products/${productId}/variants/${variantId}`,
    payload,
  );
}

export async function getSellerProductStock(productId: number) {
  return getJson<{ productId: number; variants: SellerVariantItem[] }>(
    `/seller/products/${productId}/stock`,
  );
}

export async function uploadSellerProductStock(payload: {
  variantId: number;
  codes: string[];
}) {
  return postJson<{
    received: number;
    emptySkipped: number;
    added: number;
    duplicatesSkipped: number;
    skipped: number;
    availableStockCount: number;
    message: string;
  }>('/seller/products/stock', payload);
}

export async function uploadSellerVariantStockTxt(
  variantId: number,
  file: File,
) {
  const fd = new FormData();
  fd.append('file', file);
  return postFormData<{
    received: number;
    emptySkipped: number;
    added: number;
    duplicatesSkipped: number;
    skipped: number;
    availableStockCount: number;
    message: string;
  }>(`/seller/variants/${variantId}/stock-upload`, fd);
}

export type SellerStockItemRow = {
  id: number;
  codePreview: string;
  status: 'AVAILABLE' | 'RESERVED' | 'SOLD';
  uploadedAt: string;
  soldAt: string | null;
};

export async function getSellerVariantStockItems(variantId: number) {
  return getJson<{ variantId: number; items: SellerStockItemRow[] }>(
    `/seller/variants/${variantId}/stock`,
  );
}

export async function deleteSellerStockItem(stockId: number) {
  return deleteJson<{ deletedId: number; message: string }>(
    `/seller/stock/${stockId}`,
  );
}

/* ── Public catalog & product endpoints (Server & Client safe) ── */

export type PublicProductVariant = {
  id: number;
  productId?: number;
  name: string;
  price: number;
  stock?: number;
  isActive?: boolean;
  flashPrice?: number;
  flashEndsAt?: string;
};

export type PublicProductCardItem = {
  id: number;
  name: string;
  slug: string;
  catalogKey: string;
  imageUrl?: string | null;
  categoryName: string;
  categorySlug: string;
  sellerId: number;
  sellerName: string;
  sellerSlug: string;
  sellerVerified: boolean;
  ratingAvg: number;
  reviewCount: number;
  soldCount: number;
  minPrice?: number;
  baseMinPrice?: number;
  flashPrice?: number | null;
  variants: PublicProductVariant[];
};

export type PublicReviewItem = {
  id: number;
  productId: number;
  buyerName: string;
  rating: number;
  body: string;
  createdAt: string;
};

export type PublicSellerOffer = {
  productId: number;
  productSlug: string;
  sellerId: number;
  sellerName: string;
  sellerSlug: string;
  sellerVerified: boolean;
  ratingAvg: number;
  soldCount: number;
  warrantyDays: number;
  minPrice: number;
};

export type PublicProductDetail = {
  id: number;
  name: string;
  slug: string;
  catalogKey: string;
  description: string;
  imageUrl?: string | null;
  warrantyDays: number;
  affiliateCommissionPercent: number;
  ratingAvg: number;
  reviewCount: number;
  soldCount: number;
  categoryName: string;
  categorySlug: string;
  sellerId: number;
  sellerName: string;
  sellerSlug: string;
  sellerVerified: boolean;
  sellerStats: {
    soldCount: number;
    ratingAvg: number;
  };
  variants: (PublicProductVariant & { stock: number; isActive: boolean })[];
  flashEndsAt: string | null;
  serverTime?: string;
  reviews: PublicReviewItem[];
  otherOffers: PublicSellerOffer[];
};

export type PublicStoreDetail = {
  seller: {
    id: number;
    storeName: string;
    slug: string;
    status: string;
    verifiedBadge: boolean;
    soldCount: number;
    ratingAvg: number;
  };
  products: PublicProductCardItem[];
};

export async function getPublicProducts(params?: {
  category?: string;
  search?: string;
  minPrice?: string | number;
  maxPrice?: string | number;
  minRating?: string | number;
  sort?: string;
  page?: number;
  take?: number;
}) {
  const qs = new URLSearchParams();
  if (params?.category) qs.set('category', params.category);
  if (params?.search) qs.set('search', params.search);
  if (params?.minPrice !== undefined && params.minPrice !== '') {
    qs.set('minPrice', String(params.minPrice));
  }
  if (params?.maxPrice !== undefined && params.maxPrice !== '') {
    qs.set('maxPrice', String(params.maxPrice));
  }
  if (params?.minRating !== undefined && params.minRating !== '') {
    qs.set('minRating', String(params.minRating));
  }
  if (params?.sort) qs.set('sort', params.sort);
  if (params?.page) qs.set('page', String(params.page));
  if (params?.take) qs.set('take', String(params.take));

  const suffix = qs.toString();
  return getJson<{
    items: PublicProductCardItem[];
    total: number;
    page: number;
    take: number;
  }>(`/catalog/products${suffix ? `?${suffix}` : ''}`);
}

export async function getPublicProductBySlug(
  slug: string,
): Promise<PublicProductDetail | null> {
  try {
    return await getJson<PublicProductDetail>(
      `/products/${encodeURIComponent(slug)}`,
    );
  } catch (err: any) {
    if (err?.status === 404) return null;
    throw err;
  }
}

export async function getPublicStoreBySlug(
  slug: string,
): Promise<PublicStoreDetail | null> {
  try {
    return await getJson<PublicStoreDetail>(
      `/products/stores/${encodeURIComponent(slug)}`,
    );
  } catch (err: any) {
    if (err?.status === 404) return null;
    throw err;
  }
}

export type HomepageData = {
  serverTime?: string;
  banners: {
    id: number;
    title: string;
    imageUrl: string;
    linkUrl: string | null;
  }[];
  categories: {
    id: number;
    name: string;
    slug: string;
    productCount: number;
  }[];
  bestSellers: PublicProductCardItem[];
  flashSales: {
    id: number;
    productId: number;
    productName: string;
    productSlug: string;
    imageUrl?: string | null;
    categorySlug: string;
    variantName: string;
    normalPrice: number;
    salePrice: number;
    endsAt: string;
    ratingAvg: number;
    reviewCount: number;
    soldCount: number;
  }[];
  featuredStores: {
    id: number;
    sellerName: string;
    sellerSlug: string;
    verified: boolean;
    rating: number;
    topProductNames: string[];
  }[];
};

export async function getHomepageData() {
  return getJson<HomepageData>('/products/homepage');
}

/* ── Orders & Checkout endpoints ── */

export type PublicOrderItemSummary = {
  id: number;
  productId: number;
  productName: string;
  productSlug: string;
  variantName: string;
  qty: number;
  unitPrice: number;
  lineTotal: number;
};

export type PublicOrderStatusResponse = {
  id: number;
  invoiceNo: string;
  orderType: 'MARKETPLACE' | 'TOPUP';
  buyerName: string;
  subtotal: number;
  discount: number;
  total: number;
  status:
    | 'PENDING_PAYMENT'
    | 'PAID'
    | 'DELIVERED'
    | 'COMPLETED'
    | 'DISPUTED'
    | 'REFUNDED'
    | 'FAILED'
    | 'EXPIRED';
  snapToken?: string | null;
  snapRedirectUrl?: string | null;
  createdAt: string;
  deliveredAt: string | null;
  completedAt: string | null;
  items: PublicOrderItemSummary[];
};

export type OrderDeliveryResponse = {
  id: number;
  invoiceNo: string;
  buyerName: string;
  buyerEmail: string;
  subtotal: number;
  discount: number;
  total: number;
  status: PublicOrderStatusResponse['status'];
  deliveredAt: string | null;
  completedAt: string | null;
  items: (PublicOrderItemSummary & {
    warrantyUntil: string | null;
    hasReview: boolean;
    codes: string[];
  })[];
};

export async function validateCheckoutVoucher(code: string, subtotal: number) {
  return postJson<{
    id: number;
    code: string;
    value: number;
    minOrder: number;
  }>('/checkout/validate-voucher', { code, subtotal });
}

export async function createMarketplaceOrder(payload: {
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  voucherCode?: string;
  items: { variantId: number; qty: number }[];
}) {
  return postJson<{
    id: number;
    invoiceNo: string;
    status: string;
    subtotal: number;
    discount: number;
    total: number;
    snapToken: string | null;
    snapRedirectUrl: string | null;
    accessToken: string;
    createdAt: string;
  }>('/checkout', payload);
}

export type InvoiceStatusResponse = {
  invoiceNo: string;
  orderType: string;
  subtotal: number;
  discount: number;
  total: number;
  status: PublicOrderStatusResponse['status'];
  createdAt: string;
  updatedAt: string;
  deliveredAt: string | null;
  completedAt: string | null;
  items: PublicOrderItemSummary[];
};

export async function getInvoiceStatus(invoiceNo: string) {
  return getJson<InvoiceStatusResponse>(
    `/orders/${encodeURIComponent(invoiceNo)}/status`,
  );
}

export async function getPublicOrderStatus(invoiceNo: string) {
  return getJson<PublicOrderStatusResponse>(
    `/orders/${encodeURIComponent(invoiceNo)}`,
  );
}

export async function getOrderDelivery(invoiceNo: string, token: string) {
  return getJson<OrderDeliveryResponse>(
    `/orders/${encodeURIComponent(invoiceNo)}?token=${encodeURIComponent(token)}`,
  );
}

export async function confirmOrderCompleted(invoiceNo: string, token: string) {
  return postJson<{ invoiceNo: string; status: string }>(
    `/orders/${encodeURIComponent(invoiceNo)}/complete?token=${encodeURIComponent(token)}`,
    {},
  );
}

export async function submitOrderReview(
  invoiceNo: string,
  token: string,
  payload: { orderItemId: number; rating: number; body: string },
) {
  return postJson<{ id: number }>(
    `/orders/${encodeURIComponent(invoiceNo)}/reviews?token=${encodeURIComponent(token)}`,
    payload,
  );
}

export type ClaimMessageRecord = {
  id: number;
  senderRole: string;
  body: string;
  evidenceUrl: string | null;
  createdAt: string;
};

export type ClaimRecord = {
  id: number;
  orderItemId: number;
  invoiceNo: string;
  orderStatus: PublicOrderStatusResponse['status'];
  productName: string;
  productSlug: string;
  variantName: string;
  sellerName: string;
  buyerName: string;
  buyerEmail: string;
  qty: number;
  lineTotal: number;
  sellerEarning: number;
  escrowStatus: string;
  reason: string;
  status:
    | 'OPEN'
    | 'RESPONDED'
    | 'ESCALATED'
    | 'RESOLVED_BUYER'
    | 'RESOLVED_SELLER';
  previousStatus: PublicOrderStatusResponse['status'];
  resolvedNote: string | null;
  createdAt: string;
  updatedAt: string;
  messages: ClaimMessageRecord[];
};

export async function getOrderClaims(invoiceNo: string, token: string) {
  return getJson<ClaimRecord[]>(
    `/orders/${encodeURIComponent(invoiceNo)}/claims?token=${encodeURIComponent(token)}`,
  );
}

export async function openOrderClaim(
  invoiceNo: string,
  token: string,
  payload: { orderItemId: number; reason: string; files?: File[] },
) {
  const fd = new FormData();
  fd.append('orderItemId', String(payload.orderItemId));
  fd.append('reason', payload.reason);
  for (const file of payload.files ?? []) {
    fd.append('files', file);
  }
  return postFormData<ClaimRecord>(
    `/orders/${encodeURIComponent(invoiceNo)}/claims?token=${encodeURIComponent(token)}`,
    fd,
  );
}

export async function escalateOrderClaim(
  claimId: number,
  token: string,
  note?: string,
) {
  return postJson<ClaimRecord>(
    `/orders/claims/${claimId}/escalate?token=${encodeURIComponent(token)}`,
    { note },
  );
}

export async function getSellerClaims() {
  return getJson<ClaimRecord[]>('/seller/claims');
}

export async function respondSellerClaim(
  claimId: number,
  body: string,
  files?: File[],
) {
  const fd = new FormData();
  fd.append('body', body);
  for (const file of files ?? []) {
    fd.append('files', file);
  }
  return postFormData<ClaimRecord>(`/seller/claims/${claimId}/respond`, fd);
}

export async function approveSellerClaim(claimId: number) {
  return postJson<ClaimRecord>(`/seller/claims/${claimId}/approve`, {});
}

export async function getAdminClaims(status?: string) {
  const qs = status ? `?status=${encodeURIComponent(status)}` : '';
  return getJson<ClaimRecord[]>(`/admin/claims${qs}`);
}

export async function decideAdminClaim(
  claimId: number,
  decision: 'RESOLVED_BUYER' | 'RESOLVED_SELLER',
  resolvedNote?: string,
) {
  return postJson<ClaimRecord>(`/admin/claims/${claimId}/decide`, {
    decision,
    resolvedNote,
  });
}

export type AdminSellerItem = {
  id: number;
  storeName: string;
  slug: string;
  status: string;
  verifiedBadge: boolean;
  verifyMethod: string | null;
  bankName: string | null;
  bankAccountNumber: string | null;
  bankAccountName: string | null;
  rejectNote: string | null;
  createdAt: string;
  user: { id: number; name: string; email: string };
  _count: { products: number };
};

export async function getAdminSellers({
  search,
  status,
  page = 1,
  take = 50,
}: {
  search?: string;
  status?: string;
  page?: number;
  take?: number;
}) {
  const params = new URLSearchParams();
  if (search) params.set('search', search);
  if (status) params.set('status', status);
  params.set('page', String(page));
  params.set('take', String(take));

  return getJson<{
    items: AdminSellerItem[];
    total: number;
    page: number;
    take: number;
  }>(`/admin/sellers?${params.toString()}`);
}

export async function verifySellerByAdmin(id: number, decision: 'APPROVE' | 'REJECT', rejectNote?: string) {
  return patchJson<{ seller: AdminSellerItem }>(`/admin/sellers/${id}/verify`, {
    decision,
    ...(decision === 'REJECT' ? { rejectNote } : {}),
  });
}

export async function blockSellerByAdmin(id: number, reason?: string) {
  return patchJson<{ seller: AdminSellerItem; hiddenProductsCount: number }>(
    `/admin/sellers/${id}/block`,
    { ...(reason ? { reason } : {}) },
  );
}

export async function getSellerKtpImage(id: number) {
  const res = await request(`/admin/sellers/${id}/ktp`, {
    method: 'GET',
    cache: 'no-store',
  });
  return res;
}

export async function loginSeller(payload: {
  email: string;
  password: string;
}) {
  return postJson<{
    user: {
      id: number;
      email: string;
      name: string;
      role: string;
      locale: string;
      seller: {
        id: number;
        storeName: string;
        slug: string;
        status: string;
        verifiedBadge: boolean;
      } | null;
      affiliate: { id: number; referralCode: string } | null;
    };
  }>('/auth/login', payload);
}

export async function registerSeller(payload: {
  storeName: string;
  ownerName: string;
  email: string;
  password: string;
  locale?: string;
}) {
  return postJson<{
    user: {
      id: number;
      email: string;
      name: string;
      role: string;
      locale: string;
      seller: {
        id: number;
        storeName: string;
        slug: string;
        status: string;
        verifiedBadge: boolean;
      };
    };
  }>('/auth/register/seller', payload);
}

export type ChatMessageItem = {
  id: number;
  threadId?: number;
  senderRole: string;
  body: string;
  createdAt: string;
};

export type BuyerChatThread = {
  id: number;
  buyerName: string;
  productId: number;
  productName: string;
  productSlug: string;
  storeName: string;
  storeSlug: string;
  sellerVerified: boolean;
  createdAt: string;
  messages: ChatMessageItem[];
};

export type SellerChatThread = {
  id: number;
  buyerName: string;
  productId: number;
  productName: string;
  productSlug: string;
  createdAt: string;
  lastMessage: string;
  lastMessageAt: string;
  messages: ChatMessageItem[];
};

export async function createChatThread(payload: {
  productId: number;
  buyerName: string;
  buyerEmail: string;
  initialMessage?: string;
}) {
  return postJson<{
    threadId: number;
    accessToken: string;
    chatPath: string;
    emailSent: boolean;
    storeName: string;
    product: { id: number; name: string; slug: string };
  }>('/chat/threads', payload);
}

export async function getBuyerChatThread(token: string) {
  return getJson<BuyerChatThread>(`/chat/${encodeURIComponent(token)}`);
}

export async function sendBuyerChatMessage(token: string, body: string) {
  return postJson<ChatMessageItem>(
    `/chat/${encodeURIComponent(token)}/messages`,
    { body },
  );
}

export async function getSellerChatThreads() {
  return getJson<SellerChatThread[]>('/seller/chat/threads');
}

export async function sendSellerChatMessage(threadId: number, body: string) {
  return postJson<ChatMessageItem>(`/seller/chat/${threadId}/messages`, {
    body,
  });
}

/* ── Flash Sale endpoints ── */

export type FlashSaleStatus = 'ACTIVE' | 'UPCOMING' | 'ENDED' | 'DISABLED';

export type ActiveFlashSaleItem = {
  id: number;
  variantId: number;
  variantName: string;
  productId: number;
  productName: string;
  productSlug: string;
  imageUrl?: string | null;
  categoryName: string;
  categorySlug: string;
  sellerId: number;
  sellerName: string;
  sellerSlug: string;
  sellerVerified: boolean;
  normalPrice: number;
  salePrice: number;
  discountPercent: number;
  availableStock: number;
  startsAt: string;
  endsAt: string;
  ratingAvg: number;
  reviewCount: number;
  soldCount: number;
};

export type SellerFlashSaleRow = {
  id: number;
  variantId: number;
  productId: number;
  productName: string;
  productSlug: string;
  productStatus: string;
  variantName: string;
  normalPrice: number;
  salePrice: number;
  discountPercent: number;
  availableStock: number;
  startsAt: string;
  endsAt: string;
  isActive: boolean;
  status: FlashSaleStatus;
};

export type AdminFlashSaleRow = {
  id: number;
  variantId: number;
  variantName: string;
  productId: number;
  productName: string;
  productSlug: string;
  productStatus: string;
  sellerId: number;
  sellerName: string;
  sellerSlug: string;
  normalPrice: number;
  salePrice: number;
  discountPercent: number;
  availableStock: number;
  startsAt: string;
  endsAt: string;
  isActive: boolean;
  status: FlashSaleStatus;
};

export async function getActiveFlashSales() {
  return getJson<{ serverTime: string; items: ActiveFlashSaleItem[] }>(
    '/catalog/flash-sales/active',
  );
}

export async function getSellerFlashSales() {
  return getJson<{ serverTime: string; items: SellerFlashSaleRow[] }>(
    '/seller/flash-sales',
  );
}

export async function createSellerFlashSale(payload: {
  variantId: number;
  salePrice: number;
  startsAt: string;
  endsAt: string;
}) {
  return postJson<SellerFlashSaleRow & { serverTime: string }>(
    '/seller/flash-sales',
    payload,
  );
}

export async function disableSellerFlashSale(id: number) {
  return patchJson<{
    id: number;
    isActive: boolean;
    status: FlashSaleStatus;
    message: string;
  }>(`/seller/flash-sales/${id}/disable`, {});
}

export async function getAdminFlashSales(status?: string) {
  const qs = status && status !== 'ALL' ? `?status=${encodeURIComponent(status)}` : '';
  return getJson<{ serverTime: string; items: AdminFlashSaleRow[] }>(
    `/admin/flash-sales${qs}`,
  );
}

export async function disableAdminFlashSale(id: number) {
  return patchJson<{
    id: number;
    isActive: boolean;
    status: FlashSaleStatus;
    message: string;
  }>(`/admin/flash-sales/${id}/disable`, {});
}

/* ── Seller Dashboard & Orders endpoints ── */

export type SellerOrderItemBreakdown = {
  id: number;
  productId: number;
  productName: string;
  productSlug: string;
  variantId: number;
  variantName: string;
  qty: number;
  unitPrice: number;
  lineTotal: number;
  platformFee: number;
  affiliateFee: number;
  sellerEarning: number;
  escrowStatus: 'NONE' | 'HELD' | 'RELEASED' | 'REFUNDED';
  warrantyUntil: string | null;
};

export type SellerOrderRow = {
  id: number;
  invoiceNo: string;
  status:
    | 'PENDING_PAYMENT'
    | 'PAID'
    | 'DELIVERED'
    | 'COMPLETED'
    | 'DISPUTED'
    | 'REFUNDED'
    | 'FAILED'
    | 'EXPIRED';
  buyerName: string;
  subtotal: number;
  platformFee: number;
  affiliateFee: number;
  sellerEarning: number;
  createdAt: string;
  deliveredAt: string | null;
  releaseAt: string | null;
  completedAt: string | null;
  items: SellerOrderItemBreakdown[];
};

export type SellerDashboardResponse = {
  seller: {
    id: number;
    storeName: string;
    slug: string;
    status: string;
    verifiedBadge: boolean;
  };
  metrics: {
    ordersToday: number;
    ordersYesterday: number;
    ordersThisMonth: number;
    successfulTransactionsCount: number;
    omzetToday: number;
    omzetThisMonth: number;
    omzetTotal: number;
    heldBalance: number;
    availableBalance: number;
  };
  recentOrders: SellerOrderRow[];
  lowStockAlerts: {
    productId: number;
    productName: string;
    minStock: number;
  }[];
  storeHealth: {
    ratingAvg: number;
    reviewCount: number;
    totalSold: number;
    deliverySuccessRate: number | null;
    openClaimsCount: number;
  };
};

export async function getSellerDashboard() {
  return getJson<SellerDashboardResponse>('/seller/dashboard');
}

export async function getSellerOrders(params?: {
  status?: string;
  page?: number;
  take?: number;
}) {
  const qs = new URLSearchParams();
  if (params?.status && params.status !== 'ALL') qs.set('status', params.status);
  if (params?.page) qs.set('page', String(params.page));
  if (params?.take) qs.set('take', String(params.take));
  const suffix = qs.toString();
  return getJson<{
    items: SellerOrderRow[];
    total: number;
    page: number;
    take: number;
  }>(`/seller/orders${suffix ? `?${suffix}` : ''}`);
}

/* ── Withdrawals endpoints (Seller, Affiliate, Admin) ── */

export type WithdrawalStatus = 'REQUESTED' | 'PAID' | 'REJECTED';
export type WithdrawalMethod = 'BANK' | 'EWALLET';

export type WithdrawalItem = {
  id: number;
  actorType: 'SELLER' | 'AFFILIATE' | 'ADMIN';
  sellerId: number | null;
  affiliateId: number | null;
  amount: number;
  method: string;
  destinationName: string;
  accountNumber: string;
  accountName: string;
  status: WithdrawalStatus;
  rejectNote: string | null;
  processedAt: string | null;
  createdAt: string;
};

export type AdminWithdrawalItem = WithdrawalItem & {
  actorName: string;
  actorEmail: string | null;
};

export async function getSellerWithdrawals() {
  return getJson<{
    minAmount: number;
    seller: {
      id: number;
      storeName: string;
      ownerName: string;
      status: string;
      bankName: string | null;
      bankAccountNumber: string | null;
      bankAccountName: string | null;
      balanceHeld: number;
      balanceAvailable: number;
    };
    items: WithdrawalItem[];
  }>('/seller/withdrawals');
}

export async function createSellerWithdrawal(payload: {
  amount: number;
  method: WithdrawalMethod;
  destinationName: string;
  accountNumber: string;
  accountName: string;
}) {
  return postJson<{ withdrawal: WithdrawalItem; balanceAvailable: number }>(
    '/seller/withdrawals',
    payload,
  );
}

export async function getAffiliateWithdrawals() {
  return getJson<{
    minAmount: number;
    affiliate: {
      id: number;
      referralCode: string;
      ownerName: string;
      balanceHeld: number;
      balanceAvailable: number;
    };
    items: WithdrawalItem[];
  }>('/affiliate/withdrawals');
}

export async function createAffiliateWithdrawal(payload: {
  amount: number;
  method: WithdrawalMethod;
  destinationName: string;
  accountNumber: string;
  accountName: string;
}) {
  return postJson<{ withdrawal: WithdrawalItem; balanceAvailable: number }>(
    '/affiliate/withdrawals',
    payload,
  );
}

export async function getAdminWithdrawals(status?: string) {
  const qs = status && status !== 'ALL' ? `?status=${encodeURIComponent(status)}` : '';
  return getJson<{
    totalPendingAmount: number;
    totalPendingCount: number;
    items: AdminWithdrawalItem[];
  }>(`/admin/withdrawals${qs}`);
}

export async function processAdminWithdrawal(
  id: number,
  payload: { status: 'PAID' | 'REJECTED'; rejectNote?: string },
) {
  return patchJson<WithdrawalItem>(`/admin/withdrawals/${id}`, payload);
}
