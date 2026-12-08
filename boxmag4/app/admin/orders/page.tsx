"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ORDER_STATUS_LABELS,
  ORDER_STATUS_OPTIONS,
  PAYMENT_STATUS_OPTIONS,
  formatOfferStatus,
  formatPaymentStatus,
  offerBadgeClass,
  orderNeedsManualOfferResponse,
  paymentBadgeClass,
  type OrderStatusValue,
} from "../admin-ro";
import {
  ARCHIVED_ORDERS_VIEW,
  type AdminOrder,
  getBackendBaseUrl,
} from "../components/admin-types";
import { AdminBreadcrumb, SectionTitle } from "../components/admin-ui";

function formatOrderDate(value: string): string {
  return new Date(value).toLocaleDateString("ro-RO", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function formatOrderTime(value: string): string {
  return new Date(value).toLocaleTimeString("ro-RO", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

const ORDERS_PAGE_SIZE = 10;
const SEARCH_DEBOUNCE_MS = 300;

export default function AdminOrdersPage() {
  return (
    <Suspense fallback={null}>
      <AdminOrdersPageContent />
    </Suspense>
  );
}

function AdminOrdersPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const showArchived = searchParams.get("view") === ARCHIVED_ORDERS_VIEW;
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [isLoadingOrders, setIsLoadingOrders] = useState(true);
  const [ordersError, setOrdersError] = useState<string | null>(null);
  const [updatingOrderId, setUpdatingOrderId] = useState<number | null>(null);
  const [ordersPage, setOrdersPage] = useState(1);
  const [ordersTotal, setOrdersTotal] = useState(0);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("");
  const [includeAbandoned, setIncludeAbandoned] = useState(false);
  const [archivingOrderId, setArchivingOrderId] = useState<number | null>(null);

  const backendBaseUrl = useMemo(() => getBackendBaseUrl(), []);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      const nextSearch = searchInput.trim();
      setSearch((current) => {
        if (current !== nextSearch) setOrdersPage(1);
        return nextSearch;
      });
    }, SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(timeout);
  }, [searchInput]);

  useEffect(() => {
    const controller = new AbortController();
    const loadOrders = async () => {
      setIsLoadingOrders(true);
      setOrdersError(null);
      try {
        const params = new URLSearchParams({
          page: String(ordersPage),
          pageSize: String(ORDERS_PAGE_SIZE),
        });
        if (search) params.set("q", search);
        if (statusFilter) params.set("status", statusFilter);
        if (paymentFilter) params.set("paymentStatus", paymentFilter);
        if (includeAbandoned) params.set("includeAbandoned", "true");
        params.set("archived", showArchived ? "true" : "false");

        const response = await fetch(`${backendBaseUrl}/api/orders?${params}`, {
          credentials: "include",
          signal: controller.signal,
        });
        const payload = (await response.json()) as {
          ok?: boolean;
          data?: AdminOrder[];
          meta?: { total?: number };
          message?: string;
        };
        if (
          !response.ok ||
          payload.ok !== true ||
          !Array.isArray(payload.data)
        ) {
          throw new Error(
            payload.message ?? `Failed with status ${response.status}`,
          );
        }
        setOrders(payload.data);
        setOrdersTotal(payload.meta?.total ?? payload.data.length);
      } catch (error) {
        if (controller.signal.aborted) return;
        setOrdersError(
          error instanceof Error
            ? error.message
            : "Nu s-au putut încărca comenzile",
        );
      } finally {
        if (!controller.signal.aborted) setIsLoadingOrders(false);
      }
    };

    void loadOrders();
    return () => controller.abort();
  }, [
    backendBaseUrl,
    ordersPage,
    search,
    statusFilter,
    paymentFilter,
    includeAbandoned,
    showArchived,
  ]);

  const switchView = (archived: boolean) => {
    if (archived === showArchived) return;
    setOrdersPage(1);
    router.replace(
      archived ? `/admin/orders?view=${ARCHIVED_ORDERS_VIEW}` : "/admin/orders",
      { scroll: false },
    );
  };

  const handleArchiveToggle = async (orderId: number, archived: boolean) => {
    setArchivingOrderId(orderId);
    try {
      const response = await fetch(
        `${backendBaseUrl}/api/orders/${orderId}/archive`,
        {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ archived }),
        },
      );
      const payload = (await response.json()) as {
        ok?: boolean;
        message?: string;
      };
      if (!response.ok || payload.ok !== true) {
        throw new Error(
          payload.message ?? `Failed with status ${response.status}`,
        );
      }
      // The order now belongs to the other tab.
      setOrders((prev) => prev.filter((order) => order.id !== orderId));
      setOrdersTotal((prev) => Math.max(0, prev - 1));
    } catch (error) {
      setOrdersError(
        error instanceof Error
          ? error.message
          : archived
            ? "Nu s-a putut arhiva comanda"
            : "Nu s-a putut restaura comanda",
      );
    } finally {
      setArchivingOrderId(null);
    }
  };

  const handleOrderStatusChange = async (
    orderId: number,
    nextStatus: OrderStatusValue,
  ) => {
    setUpdatingOrderId(orderId);
    try {
      const response = await fetch(
        `${backendBaseUrl}/api/orders/${orderId}/status`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ status: nextStatus }),
        },
      );
      const payload = (await response.json()) as {
        ok?: boolean;
        message?: string;
      };
      if (!response.ok || payload.ok !== true) {
        throw new Error(
          payload.message ?? `Failed with status ${response.status}`,
        );
      }

      setOrders((prev) =>
        prev.map((order) =>
          order.id === orderId ? { ...order, status: nextStatus } : order,
        ),
      );
    } catch (error) {
      setOrdersError(
        error instanceof Error
          ? error.message
          : "Nu s-a putut actualiza statusul comenzii",
      );
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const totalOrdersPages = Math.max(
    1,
    Math.ceil(ordersTotal / ORDERS_PAGE_SIZE),
  );
  const safeOrdersPage = Math.min(ordersPage, totalOrdersPages);
  const hasFilters = Boolean(search || statusFilter || paymentFilter);

  return (
    <div>
      <AdminBreadcrumb current="Comenzi" />

      <section className="w-full bg-white px-6 lg:px-20 py-8">
        <div className="max-w-7xl mx-auto rounded-[28px] border border-black/15 bg-white overflow-hidden">
          <SectionTitle
            title="Comenzi"
            subtitle="Date încărcate din comenzi și contacte"
          />

          <div className="p-6 lg:p-8 space-y-6">
            <div
              role="tablist"
              aria-label="Comenzi active sau arhivate"
              className="inline-flex rounded-lg border border-gray-300 bg-gray-50 p-1"
            >
              {[
                { archived: false, label: "Active" },
                { archived: true, label: "Arhivate" },
              ].map((tab) => {
                const isActive = tab.archived === showArchived;
                return (
                  <button
                    key={tab.label}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => switchView(tab.archived)}
                    className={`rounded-md px-4 py-1.5 text-sm font-semibold transition-colors ${
                      isActive
                        ? "bg-my-red text-white shadow-sm"
                        : "text-gray-700 hover:bg-white"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col lg:flex-row lg:items-end gap-3">
              <label className="flex-1 text-sm text-gray-700">
                <span className="block mb-1 font-semibold">Caută</span>
                <input
                  id="orders-search"
                  type="search"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="ORD-0012, nume, companie sau email"
                  className="h-9 w-full rounded-md border border-gray-300 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-my-red focus:border-my-red"
                />
              </label>
              <label className="text-sm text-gray-700">
                <span className="block mb-1 font-semibold">Status</span>
                <select
                  id="orders-status-filter"
                  value={statusFilter}
                  onChange={(event) => {
                    setStatusFilter(event.target.value);
                    setOrdersPage(1);
                  }}
                  className="h-9 rounded-md border border-gray-300 bg-white px-2 text-sm"
                >
                  <option value="">Toate</option>
                  {ORDER_STATUS_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {ORDER_STATUS_LABELS[option]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm text-gray-700">
                <span className="block mb-1 font-semibold">Plată</span>
                <select
                  id="orders-payment-filter"
                  value={paymentFilter}
                  onChange={(event) => {
                    setPaymentFilter(event.target.value);
                    setOrdersPage(1);
                  }}
                  className="h-9 rounded-md border border-gray-300 bg-white px-2 text-sm"
                >
                  <option value="">Toate</option>
                  {PAYMENT_STATUS_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {formatPaymentStatus(option)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex h-9 items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={includeAbandoned}
                  onChange={(event) => {
                    setIncludeAbandoned(event.target.checked);
                    setOrdersPage(1);
                  }}
                />
                Arată plățile abandonate
              </label>
            </div>

            <div className="rounded-xl border border-gray-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead className="bg-my-light-gray2 text-gray-800">
                    <tr>
                      <th className="px-4 py-3 text-left font-semibold">
                        ID comandă
                      </th>
                      <th className="px-4 py-3 text-left font-semibold">
                        Data
                      </th>
                      <th className="px-4 py-3 text-left font-semibold">
                        Client
                      </th>
                      <th className="px-4 py-3 text-left font-semibold">
                        Companie
                      </th>
                      <th className="px-4 py-3 text-left font-semibold">
                        Tip cutie
                      </th>
                      <th className="px-4 py-3 text-left font-semibold">
                        Cantitate
                      </th>
                      <th className="px-4 py-3 text-left font-semibold">
                        Răspuns
                      </th>
                      <th className="px-4 py-3 text-left font-semibold">
                        Plată Stripe
                      </th>
                      <th className="px-4 py-3 text-left font-semibold">
                        Status
                      </th>
                      <th className="px-4 py-3 text-left font-semibold">
                        <span className="sr-only">Arhivă</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {isLoadingOrders ? (
                      <tr className="border-t border-gray-200">
                        <td className="px-4 py-3 text-gray-500" colSpan={10}>
                          Se încarcă comenzile...
                        </td>
                      </tr>
                    ) : null}
                    {!isLoadingOrders && ordersError ? (
                      <tr className="border-t border-gray-200">
                        <td className="px-4 py-3 text-red-600" colSpan={10}>
                          Eroare la încărcarea comenzilor: {ordersError}
                        </td>
                      </tr>
                    ) : null}
                    {!isLoadingOrders && !ordersError && orders.length === 0 ? (
                      <tr className="border-t border-gray-200">
                        <td className="px-4 py-3 text-gray-500" colSpan={10}>
                          {hasFilters
                            ? "Nicio comandă nu corespunde filtrelor."
                            : showArchived
                              ? "Nu există comenzi arhivate."
                              : "Nu există comenzi."}
                        </td>
                      </tr>
                    ) : null}
                    {!isLoadingOrders && !ordersError
                      ? orders.map((order) => (
                          <tr
                            key={order.id}
                            className="border-t border-gray-200 cursor-pointer transition-colors hover:bg-gray-50"
                            onClick={() =>
                              router.push(`/admin/orders/${order.id}`)
                            }
                          >
                            <td className="px-4 py-3 font-medium text-my-red">
                              <Link
                                href={`/admin/orders/${order.id}`}
                                className="hover:underline"
                                onClick={(event) => event.stopPropagation()}
                              >
                                {order.orderNumber}
                              </Link>
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap">
                              <div>{formatOrderDate(order.createdAt)}</div>
                              <div className="text-xs text-gray-500">
                                {formatOrderTime(order.createdAt)}
                              </div>
                            </td>
                            <td className="px-4 py-3">{order.customerName}</td>
                            <td className="px-4 py-3">{order.companyName}</td>
                            <td className="px-4 py-3">{order.boxTypeName}</td>
                            <td className="px-4 py-3">{order.quantity}</td>
                            <td className="px-4 py-3">
                              {orderNeedsManualOfferResponse(order) ? (
                                <span
                                  className={`inline-block rounded-full px-2.5 py-1 text-xs font-bold ${offerBadgeClass(order.offerSentAt)}`}
                                >
                                  {formatOfferStatus(order.offerSentAt)}
                                </span>
                              ) : (
                                <span className="text-gray-400">—</span>
                              )}
                            </td>
                            <td className="px-4 py-3">
                              {order.stripeSessionId && order.paymentStatus ? (
                                <span
                                  className={`inline-block rounded-full px-2.5 py-1 text-xs font-bold uppercase ${paymentBadgeClass(order.paymentStatus)}`}
                                >
                                  {formatPaymentStatus(order.paymentStatus)}
                                </span>
                              ) : (
                                <span className="text-gray-400">—</span>
                              )}
                            </td>
                            <td
                              className="px-4 py-3"
                              onClick={(event) => event.stopPropagation()}
                            >
                              <OrderStatusControl
                                orderId={order.id}
                                status={order.status}
                                disabled={updatingOrderId === order.id}
                                onChange={handleOrderStatusChange}
                              />
                            </td>
                            <td
                              className="px-4 py-3"
                              onClick={(event) => event.stopPropagation()}
                            >
                              <button
                                type="button"
                                disabled={archivingOrderId === order.id}
                                onClick={() =>
                                  void handleArchiveToggle(order.id, !showArchived)
                                }
                                title={
                                  showArchived
                                    ? "Mută comanda înapoi în lista activă"
                                    : "Mută comanda în Arhivate"
                                }
                                className="whitespace-nowrap rounded-md border border-gray-300 bg-white px-2.5 py-1 text-xs font-semibold text-gray-700 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                {showArchived ? "Restaurează" : "Arhivează"}
                              </button>
                            </td>
                          </tr>
                        ))
                      : null}
                  </tbody>
                </table>
              </div>
            </div>
            {!ordersError && ordersTotal > 0 ? (
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <span className="text-sm text-gray-600">
                  Afișare{" "}
                  <span className="font-semibold">
                    {(safeOrdersPage - 1) * ORDERS_PAGE_SIZE + 1}
                  </span>
                  {"–"}
                  <span className="font-semibold">
                    {Math.min(safeOrdersPage * ORDERS_PAGE_SIZE, ordersTotal)}
                  </span>{" "}
                  din <span className="font-semibold">{ordersTotal}</span>{" "}
                  {showArchived ? "comenzi arhivate" : "comenzi"}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setOrdersPage((prev) => Math.max(1, prev - 1))
                    }
                    disabled={safeOrdersPage <= 1 || isLoadingOrders}
                    className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-800 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Înapoi
                  </button>
                  <span className="text-sm text-gray-600">
                    Pagina{" "}
                    <span className="font-semibold">{safeOrdersPage}</span> din{" "}
                    <span className="font-semibold">{totalOrdersPages}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setOrdersPage((prev) =>
                        Math.min(totalOrdersPages, prev + 1),
                      )
                    }
                    disabled={safeOrdersPage >= totalOrdersPages || isLoadingOrders}
                    className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-800 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Înainte
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </section>
    </div>
  );
}

function OrderStatusControl({
  orderId,
  status,
  disabled,
  onChange,
}: {
  orderId: number;
  status: string;
  disabled: boolean;
  onChange: (orderId: number, nextStatus: OrderStatusValue) => Promise<void>;
}) {
  const normalizedStatus = status.toLowerCase();
  const selectedStatus = ORDER_STATUS_OPTIONS.includes(
    normalizedStatus as OrderStatusValue,
  )
    ? (normalizedStatus as OrderStatusValue)
    : "new";

  return (
    <select
      value={selectedStatus}
      disabled={disabled}
      onChange={(event) =>
        void onChange(orderId, event.target.value as OrderStatusValue)
      }
      className="h-8 rounded-md border border-gray-300 bg-white px-2 text-xs text-gray-900 focus:outline-none focus:ring-2 focus:ring-my-red focus:border-my-red disabled:bg-gray-100 disabled:text-gray-500"
    >
      {ORDER_STATUS_OPTIONS.map((option) => (
        <option key={option} value={option}>
          {ORDER_STATUS_LABELS[option]}
        </option>
      ))}
    </select>
  );
}
