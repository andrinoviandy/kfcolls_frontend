import React, { useEffect, useState } from "react";
import {
  FaClipboardList,
  FaFileInvoiceDollar,
  FaExchangeAlt,
  FaTruck,
  FaMoneyBillWave,
  FaCheckCircle,
  FaSearch,
  FaTimes,
  FaChevronLeft,
  FaChevronRight,
  FaInbox,
  FaSyncAlt,
} from "react-icons/fa";
import storeSchema from "global/store";

// =====================================================
// KONFIGURASI TUGAS BERDASARKAN ROLE
// =====================================================
const TASKS_BY_ROLE = {
  SALES: [
    { id: "penerimaan-tukar", countKey: "penerimaan_penugasan_tukar_faktur", listAction: "getDaftarPekerjaanPenerimaanPenugasanTukarFaktur", title: "Penerimaan Penugasan Tukar Faktur", description: "Faktur yang baru ditugaskan untuk proses tukar faktur.", icon: FaInbox, color: "blue" },
    { id: "penerimaan-tagih", countKey: "penerimaan_penugasan_penagihan", listAction: "getDaftarPekerjaanPenerimaanPenugasanPenagihan", title: "Penerimaan Penugasan Penagihan", description: "Faktur yang baru ditugaskan untuk proses penagihan.", icon: FaInbox, color: "indigo" },
    { id: "tukar-faktur", countKey: "tukar_faktur", listAction: "getDaftarPekerjaanTukarFaktur", title: "Tukar Faktur", description: "Faktur yang harus diproses untuk tukar faktur.", icon: FaExchangeAlt, color: "violet" },
    { id: "pembayaran", countKey: "pembayaran", listAction: "getDaftarPekerjaanPembayaran", title: "Pembayaran", description: "Faktur yang perlu ditindaklanjuti pembayarannya.", icon: FaMoneyBillWave, color: "emerald" },
  ],
  ADMIN_LOGISTIK: [
    { id: "terima-pengantaran", countKey: "penerimaan_faktur_pengantaran", listAction: "getDaftarPekerjaanPenerimaanFakturPengantaran", title: "Penerimaan Faktur dari Pengantaran", description: "Faktur yang perlu dikonfirmasi penerimaannya dari pengantaran.", icon: FaTruck, color: "blue" },
    { id: "terus-inkaso", countKey: "meneruskan_faktur_ke_inkaso", listAction: "getDaftarPekerjaanMeneruskanFakturKeInkaso", title: "Meneruskan Faktur ke Inkaso", description: "Faktur yang sudah diterima dan perlu diteruskan ke Inkaso.", icon: FaFileInvoiceDollar, color: "indigo" },
  ],
  INKASO: [
    { id: "penugasan-tukar", countKey: "penugasan_tukar_faktur", listAction: "getDaftarPekerjaanPenugasanTukarFaktur", title: "Penugasan Tukar Faktur", description: "Faktur yang perlu diberikan penugasan tukar faktur.", icon: FaClipboardList, color: "blue" },
    { id: "penugasan-tagih", countKey: "penugasan_penagihan", listAction: "getDaftarPekerjaanPenugasanPenagihan", title: "Penugasan Penagihan", description: "Faktur yang perlu diberikan penugasan penagihan.", icon: FaClipboardList, color: "indigo" },
    { id: "verifikasi-tukar", countKey: "verifikasi_tukar_faktur", listAction: "getDaftarPekerjaanVerifikasiTukarFaktur", title: "Verifikasi Tukar Faktur", description: "Faktur yang menunggu verifikasi hasil tukar faktur.", icon: FaCheckCircle, color: "violet" },
    { id: "verifikasi-bayar", countKey: "verifikasi_pembayaran", listAction: "getDaftarPekerjaanVerifikasiPembayaran", title: "Verifikasi Pembayaran", description: "Pembayaran yang menunggu verifikasi Inkaso.", icon: FaMoneyBillWave, color: "emerald" },
  ],
};

// kd_ref pada referensi role_id
const ROLE_ID_MAP = {
  "03": "INKASO",
  "04": "SALES",
  "07": "ADMIN_LOGISTIK",
};

const PAGE_SIZE = 10;
const PAGE_WINDOW_SIZE = 5;

const getVisiblePages = (currentPage, totalPages) => {
  if (totalPages <= PAGE_WINDOW_SIZE + 2) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  let startPage = Math.max(2, currentPage - Math.floor(PAGE_WINDOW_SIZE / 2));
  let endPage = startPage + PAGE_WINDOW_SIZE - 1;

  if (endPage >= totalPages) {
    endPage = totalPages - 1;
    startPage = Math.max(2, endPage - PAGE_WINDOW_SIZE + 1);
  }

  const pages = [1];
  if (startPage > 2) pages.push("...");
  for (let pageNumber = startPage; pageNumber <= endPage; pageNumber += 1) {
    pages.push(pageNumber);
  }
  if (endPage < totalPages - 1) pages.push("...");
  pages.push(totalPages);

  return pages;
};

const detectRoleType = (loginAccess) => {
  const roleId = String(loginAccess?.role_id ?? "").trim();
  return ROLE_ID_MAP[roleId] || null;
};

const getResponseData = (response) => response?.data?.data ?? response?.data ?? response;

const getListRows = (response) => {
  const data = getResponseData(response);
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.list_data)) return data.list_data;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.rows)) return data.rows;
  if (Array.isArray(data?.items)) return data.items;
  return [];
};

const getPaginationMeta = (response, rows) => {
  const data = getResponseData(response) || {};

  // Format response API:
  // { page, limit, total_data, total_halaman, list_data }
  const totalRowsValue =
    data?.total_data ??
    data?.total ??
    data?.total_records ??
    data?.count ??
    data?.jumlah_data;

  const totalRows =
    totalRowsValue === undefined || totalRowsValue === null
      ? rows.length
      : Math.max(0, Number(totalRowsValue) || 0);

  const totalPagesValue = Number(data?.total_halaman);
  const totalPages = Number.isFinite(totalPagesValue) && totalPagesValue > 0
    ? totalPagesValue
    : Math.max(1, Math.ceil(totalRows / (Number(data?.limit) || PAGE_SIZE)));

  return {
    page: Math.max(1, Number(data?.page) || 1),
    limit: Math.max(1, Number(data?.limit) || PAGE_SIZE),
    totalRows,
    totalPages,
  };
};

const getCountValue = (response, countKey) => {
  if (typeof response === "number") return response;
  const data = getResponseData(response);
  if (typeof data === "number") return data;
  return Number(data?.[countKey] ?? 0) || 0;
};

const getField = (row, keys, fallback = "-") => {
  for (const key of keys) {
    const value = row?.[key];
    if (value !== undefined && value !== null && value !== "") return value;
  }
  return fallback;
};

const formatDate = (value) => {
  if (!value || value === "-") return "-";

  // Hindari pergeseran tanggal karena parsing YYYY-MM-DD sebagai UTC.
  const dateOnly = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (dateOnly) {
    return `${dateOnly[3]}/${dateOnly[2]}/${dateOnly[1]}`;
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString("id-ID");
};

const formatCurrency = (value) => {
  if (value === undefined || value === null || value === "") return "-";
  const amount = Number(value);
  if (!Number.isFinite(amount)) return value;

  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
};

const TaskAktif = ({
  loginAccess = {},
  defaultOpen = true,
  onClose,
  onSelectInvoice,
}) => {
  const detectedRole = detectRoleType(loginAccess);
  const taskConfig = detectedRole ? TASKS_BY_ROLE[detectedRole] || [] : [];

  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [activeTaskId, setActiveTaskId] = useState("");
  const [page, setPage] = useState(1);
  const [keyword, setKeyword] = useState("");
  const [debouncedKeyword, setDebouncedKeyword] = useState("");

  const [taskCounts, setTaskCounts] = useState({});
  const [countLoading, setCountLoading] = useState(false);
  const [countError, setCountError] = useState("");

  const [invoiceRows, setInvoiceRows] = useState([]);
  const [totalRows, setTotalRows] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [listLoading, setListLoading] = useState(false);
  const [listError, setListError] = useState("");
  const [listRefreshKey, setListRefreshKey] = useState(0);

  const activeTask = taskConfig.find((task) => task.id === activeTaskId) || taskConfig[0] || null;
  const safePage = Math.min(page, totalPages);

  // Debounce pencarian agar API tidak dipanggil pada setiap ketikan.
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedKeyword(keyword.trim()), 350);
    return () => clearTimeout(timer);
  }, [keyword]);

  // Refresh seluruh badge pekerjaan melalui satu API.
  // Fungsi ini dipakai saat modal dibuka dan setiap kali daftar pekerjaan diklik.
  const refreshTaskCounts = async () => {
    if (!taskConfig.length) return;

    setCountLoading(true);
    setCountError("");
    try {
      const action = storeSchema?.actions?.getTotalDaftarPekerjaan;
      if (typeof action !== "function") {
        throw new Error("Action API getTotalDaftarPekerjaan belum dikonfigurasi.");
      }

      const response = await action();
      if (response?.status === false) {
        throw new Error(response?.message || "Gagal mengambil total daftar pekerjaan.");
      }

      const countData = getResponseData(response) || {};
      const results = taskConfig.map((task) => [
        task.id,
        getCountValue(countData, task.countKey),
      ]);
      setTaskCounts(Object.fromEntries(results));
    } catch (error) {
      console.error("ERROR GET TOTAL DAFTAR PEKERJAAN:", error);
      setCountError(error?.message || "Gagal mengambil jumlah daftar pekerjaan.");
    } finally {
      setCountLoading(false);
    }
  };

  // Ambil total saat modal pertama kali dibuka.
  useEffect(() => {
    if (!isOpen || !taskConfig.length) return;
    refreshTaskCounts();
    // refreshTaskCounts sengaja dipanggil saat modal dibuka atau role berubah.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, detectedRole]);

  // Ambil daftar faktur hanya ketika salah satu pekerjaan dipilih,
  // atau ketika halaman/pencarian berubah.
  useEffect(() => {
    if (!isOpen || !activeTask) return;

    if (typeof storeSchema?.actions?.[activeTask.listAction] !== "function") {
      setInvoiceRows([]);
      setTotalRows(0);
      setTotalPages(1);
      setListError(`Action API daftar belum dikonfigurasi: ${activeTask.listAction}`);
      return;
    }

    let active = true;
    const loadListData = async () => {
      setListLoading(true);
      setListError("");
      setInvoiceRows([]);
      try {
        const getListData = storeSchema.actions[activeTask.listAction];
        const response = await getListData({
          page,
          limit: PAGE_SIZE,
          keyword: debouncedKeyword,
        });

        if (response?.status === false) {
          throw new Error(response?.message || `Gagal mengambil ${activeTask.title}`);
        }

        const rows = getListRows(response);
        const pagination = getPaginationMeta(response, rows);

        if (active) {
          setInvoiceRows(rows);
          setTotalRows(pagination.totalRows);
          setTotalPages(pagination.totalPages);

          if (pagination.page !== page && pagination.page <= pagination.totalPages) {
            setPage(pagination.page);
          }

          // Jika jumlah data berkurang dan halaman aktif sudah tidak tersedia,
          // pindahkan ke halaman terakhir yang masih valid.
          if (page > pagination.totalPages) {
            setPage(pagination.totalPages);
          }
        }
      } catch (error) {
        console.error(`ERROR GET LIST ${activeTask.id}:`, error);
        if (active) {
          setInvoiceRows([]);
          setTotalRows(0);
          setTotalPages(1);
          setListError(error?.message || "Gagal mengambil data faktur.");
        }
      } finally {
        if (active) setListLoading(false);
      }
    };

    loadListData();
    return () => { active = false; };
  }, [isOpen, activeTask?.id, page, debouncedKeyword, loginAccess, listRefreshKey]);

  const handleClose = () => {
    setIsOpen(false);
    onClose?.();
  };

  const handleSelectTask = (taskId) => {
    // Setiap klik pada Daftar Pekerjaan akan memperbarui seluruh badge.
    refreshTaskCounts();

    if (taskId === activeTaskId) {
      // Jika daftar yang sedang aktif diklik kembali,
      // paksa useEffect mengambil ulang data dari API.
      setListRefreshKey((prev) => prev + 1);
      setPage(1);
      return;
    }

    setActiveTaskId(taskId);
    setPage(1);
    setKeyword("");
    setDebouncedKeyword("");
  };

  const colorClasses = {
    blue: "bg-blue-50 text-blue-700 border-blue-100",
    indigo: "bg-indigo-50 text-indigo-700 border-indigo-100",
    violet: "bg-violet-50 text-violet-700 border-violet-100",
    emerald: "bg-emerald-50 text-emerald-700 border-emerald-100",
  };

  if (!detectedRole) return null;

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-[700] flex items-center justify-center bg-slate-950/55 p-3 backdrop-blur-sm sm:p-5"
          onClick={handleClose}
        >
          <div
            className="flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex shrink-0 items-center justify-between gap-3 bg-blue-900 px-5 py-4 text-white sm:px-6">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15 text-xl">
                  <FaClipboardList />
                </div>
                <div className="min-w-0">
                  <h2 className="text-lg font-bold sm:text-xl">Task Aktif</h2>
                  <p className="text-xs text-blue-100">Daftar pekerjaan yang perlu diselesaikan · {detectedRole.replace("_", " ")}</p>
                </div>
              </div>
              <button type="button" onClick={handleClose} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white transition hover:bg-white/15" title="Tutup">
                <FaTimes />
              </button>
            </div>

            <div className="grid min-h-0 flex-1 grid-cols-1 overflow-hidden md:grid-cols-[290px_minmax(0,1fr)]">
              <aside className="max-h-56 overflow-y-auto border-b border-slate-200 bg-slate-50 p-3 md:max-h-none md:border-b-0 md:border-r">
                <div className="mb-3 flex items-center justify-between px-1">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">Daftar Pekerjaan</h3>
                  <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-bold text-blue-700">{taskConfig.length}</span>
                </div>
                <div className="space-y-2">
                  {taskConfig.map((task) => {
                    const Icon = task.icon;
                    const selected = activeTask?.id === task.id;
                    const count = taskCounts[task.id];
                    return (
                      <button
                        type="button"
                        key={task.id}
                        onClick={() => handleSelectTask(task.id)}
                        className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left transition ${selected ? "border-blue-300 bg-blue-50 shadow-sm ring-1 ring-blue-100" : "border-slate-200 bg-white hover:border-blue-200 hover:bg-blue-50/60"}`}
                      >
                        <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${colorClasses[task.color]}`}><Icon /></span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-xs font-bold leading-5 text-slate-800">{task.title}</span>
                          <span className="mt-1 block text-[11px] text-slate-500">{countLoading ? "Mengambil jumlah..." : `${count ?? 0} faktur perlu diproses`}</span>
                        </span>
                        <span className="min-w-7 rounded-full bg-blue-600 px-2 py-1 text-center text-[10px] font-bold text-white">
                          {countLoading ? "…" : count ?? 0}
                        </span>
                      </button>
                    );
                  })}
                </div>
                {countError && <p className="mt-3 rounded-lg bg-rose-50 p-2 text-[11px] text-rose-700">{countError}</p>}
              </aside>

              <section className="flex min-h-0 flex-col overflow-hidden p-4 sm:p-5">
                {activeTask && (
                  <>
                    <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-700">{React.createElement(activeTask.icon)}</span>
                          <h3 className="text-base font-extrabold text-slate-800">{activeTask.title}</h3>
                        </div>
                        <p className="mt-2 text-xs text-slate-500">{activeTask.description}</p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2 rounded-xl bg-amber-50 px-3 py-2 text-xs font-bold text-amber-700">
                        <FaClipboardList /> {totalRows} faktur perlu dikerjakan
                      </div>
                    </div>

                    <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <div className="relative w-full sm:max-w-xs">
                        <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                          type="text"
                          value={keyword}
                          onChange={(event) => { setKeyword(event.target.value); setPage(1); }}
                          placeholder="Cari faktur, billing, customer..."
                          className="w-full rounded-full border border-slate-200 py-2 pl-9 pr-4 text-xs outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                        />
                      </div>
                      <span className="text-xs text-slate-500">Menampilkan {totalRows ? (safePage - 1) * PAGE_SIZE + 1 : 0}–{Math.min(safePage * PAGE_SIZE, totalRows)} dari {totalRows} faktur</span>
                    </div>

                    <div className="min-h-0 flex-1 overflow-auto rounded-xl border border-slate-200">
                      <table className="w-full min-w-[900px] border-collapse text-left text-xs">
                        <thead className="sticky top-0 z-10 bg-slate-100 text-[11px] uppercase tracking-wide text-slate-600 text-nowrap">
                          <tr>
                            <th className="px-4 py-3">No. Billing</th>
                            <th className="px-4 py-3">Cabang</th>
                            <th className="px-4 py-3">Customer</th>
                            <th className="px-4 py-3">Posting Date</th>
                            <th className="px-4 py-3">Jatuh Tempo</th>
                            <th className="px-4 py-3 text-right">Saldo Piutang</th>
                            <th className="px-4 py-3 text-center">Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {listLoading ? (
                            <tr><td colSpan={7} className="px-4 py-14 text-center text-blue-700"><FaSyncAlt className="mx-auto mb-2 animate-spin text-xl" />Memuat data faktur...</td></tr>
                          ) : listError ? (
                            <tr><td colSpan={7} className="px-4 py-14 text-center text-rose-600">{listError}</td></tr>
                          ) : invoiceRows.length ? invoiceRows.map((row, index) => (
                            <tr key={row?.piutang_id ?? row?.no_billing ?? index} className="border-t border-slate-100 transition hover:bg-blue-50/60">
                              <td className="whitespace-nowrap px-4 py-3 font-bold text-blue-800">{getField(row, ["no_billing"])}</td>
                              <td className="whitespace-nowrap px-4 py-3 text-slate-600">{getField(row, ["nama_cabang"])}</td>
                              <td className="min-w-[220px] px-4 py-3 font-medium text-slate-700">{getField(row, ["nama_customer"])}</td>
                              <td className="whitespace-nowrap px-4 py-3 text-slate-600">{formatDate(getField(row, ["posting_date"]))}</td>
                              <td className="whitespace-nowrap px-4 py-3 text-slate-600">{formatDate(getField(row, ["jatuh_tempo"]))}</td>
                              <td className="whitespace-nowrap px-4 py-3 text-right font-semibold text-slate-700">{formatCurrency(row?.saldo_piutang)}</td>
                              <td className="px-4 py-3 text-center">
                                <button type="button" onClick={() => onSelectInvoice?.({ ...row, task: activeTask, roleType: detectedRole })} className="rounded-full bg-blue-900 px-3 py-1.5 text-[10px] font-bold text-white transition hover:bg-blue-800">Lihat</button>
                              </td>
                            </tr>
                          )) : (
                            <tr><td colSpan={7} className="px-4 py-12 text-center text-slate-400"><FaInbox className="mx-auto mb-2 text-3xl" />Tidak ada faktur yang perlu diproses.</td></tr>
                          )}
                        </tbody>
                      </table>
                    </div>

                    <div className="mt-4 flex flex-col gap-3 border-t border-slate-100 pt-3 sm:flex-row sm:items-center sm:justify-between">
                      <p className="text-xs text-slate-500">Halaman {safePage} dari {totalPages}</p>
                      <div className="flex flex-wrap items-center justify-end gap-2">
                        <button
                          type="button"
                          disabled={safePage <= 1 || listLoading}
                          onClick={() => setPage((current) => Math.max(1, current - 1))}
                          className="inline-flex items-center gap-2 rounded-full border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <FaChevronLeft /> Sebelumnya
                        </button>

                        {getVisiblePages(safePage, totalPages).map((pageNumber, index) => (
                          pageNumber === "..." ? (
                            <span key={`ellipsis-${index}`} className="px-1 text-sm text-slate-400">...</span>
                          ) : (
                            <button
                              key={pageNumber}
                              type="button"
                              disabled={listLoading}
                              onClick={() => setPage(pageNumber)}
                              aria-current={safePage === pageNumber ? "page" : undefined}
                              className={`min-w-10 rounded-full px-3 py-2 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-60 ${safePage === pageNumber ? "bg-blue-900 text-white" : "border border-slate-200 bg-white text-slate-600 hover:border-blue-300 hover:bg-blue-50"}`}
                            >
                              {pageNumber}
                            </button>
                          )
                        ))}

                        <button
                          type="button"
                          disabled={safePage >= totalPages || listLoading}
                          onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                          className="inline-flex items-center gap-2 rounded-full border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          Berikutnya <FaChevronRight />
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </section>
            </div>

            <div className="flex shrink-0 items-center justify-end border-t border-slate-100 bg-white px-5 py-3">
              <button type="button" onClick={handleClose} className="rounded-full bg-blue-900 px-5 py-2 text-xs font-bold text-white transition hover:bg-blue-800">Tutup</button>
            </div>
          </div>
        </div>
      )}

      {!isOpen && (
        <button type="button" onClick={() => setIsOpen(true)} className="fixed bottom-5 right-5 z-[650] inline-flex items-center gap-2 rounded-full bg-blue-900 px-4 py-3 text-xs font-bold text-white shadow-xl transition hover:bg-blue-800">
          <FaClipboardList /> Task Aktif
        </button>
      )}
    </>
  );
};

export default TaskAktif;