import React, {
  useEffect,
  useMemo,
  useState,
  useRef,
} from "react";

import {
  FaMoneyBillWave,
  FaClipboardList,
  FaCheckCircle,
  FaClock,
  FaFileInvoiceDollar,
  FaBuilding,
  FaCalendarAlt,
  FaUser,
  FaEllipsisV,
  FaHashtag,
  FaInfoCircle,
  FaUniversity,
  FaCashRegister,
  FaFileUpload,
  FaCamera,
  FaTimes,
  FaTimesCircle,
  FaCreditCard,
  FaSearch,
  FaFilter,
  FaSyncAlt,
  FaChevronDown,
  FaChevronUp,
  FaChevronRight,
  FaEye,
  FaUndoAlt,
  FaBullseye,
  FaChartLine,
} from "react-icons/fa";

import {
  IoSearch,
} from "react-icons/io5";

import ReactPaginate from "react-paginate";
import Select, { components as selectComponents } from "react-select";
import { swal } from "global/helper/swal";
import storeSchema from "global/store";
import { useLocation } from "react-router-dom";


// =====================================================
// FORMAT DATE
// =====================================================

const formatDate = (date) => {

  if (!date) return "-";

  return new Date(date).toLocaleDateString(
    "id-ID",
    {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }
  );

};


// Mengambil URL lampiran dari field files, baik berupa string maupun object.
const getPenerimaanFileUrl = (files) => {
  if (!files) return "";
  if (typeof files === "string") return files;
  if (Array.isArray(files)) {
    const firstFile = files[0];
    return typeof firstFile === "string"
      ? firstFile
      : firstFile?.url || firstFile?.file_url || firstFile?.download_url || firstFile?.path || firstFile?.uri || "";
  }
  return files?.url || files?.file_url || files?.download_url || files?.path || files?.uri || "";
};


// =====================================================
// FORMAT CURRENCY
// =====================================================

const formatRupiah = (value) => {

  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return "Rp0";
  }

  return new Intl.NumberFormat(
    "id-ID",
    {
      style: "currency",
      currency: "IDR",
      minimumFractionDigits: 0,
    }
  ).format(Number(value) || 0);

};

// Format nominal ringkas khusus untuk card summary.
// Contoh: 27.000.000 -> 27 Juta, 26.600.000.000 -> 26,6 M.
const formatNominalCard = (value) => {
  const nominal = Number(value) || 0;
  const formatAngka = (angka) => new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 1,
    minimumFractionDigits: 0,
  }).format(angka);

  if (Math.abs(nominal) >= 1_000_000_000) {
    return `${formatAngka(nominal / 1_000_000_000)} M`;
  }
  if (Math.abs(nominal) >= 1_000_000) {
    return `${formatAngka(nominal / 1_000_000)} Juta`;
  }
  if (Math.abs(nominal) >= 1_000) {
    return `${formatAngka(nominal / 1_000)} Ribu`;
  }
  return formatRupiah(nominal);
};


// =====================================================
// PARSE NOMINAL
// =====================================================

const parseNominal = (value) => {

  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return 0;
  }

  if (typeof value === "number") {
    return value;
  }

  return Number(
    String(value)
      .replace(/\./g, "")
      .replace(/,/g, "")
      .replace(/\D/g, "")
  ) || 0;

};


// =====================================================
// FORMAT INPUT NOMINAL
// =====================================================

const formatInputNominal = (value) => {

  const nominal =
    parseNominal(value);

  if (!nominal) {
    return "";
  }

  // Format angka Rupiah dengan pemisah ribuan titik (tanpa koma/desimal).
  return String(Math.floor(Math.abs(nominal))).replace(/\B(?=(\d{3})+(?!\d))/g, ".");

};


// =====================================================
// DATA HELPER
// =====================================================

const firstValue = (item, ...keys) => {
  for (const key of keys) {
    if (item?.[key] !== undefined && item?.[key] !== null && item?.[key] !== "") return item[key];
  }
  return null;
};

const normalizeStatus = (item, saldoPiutang = 0, dpp = 0) => {
  if (saldoPiutang <= 0) return "SUDAH_DIBAYAR";
  if (saldoPiutang >= 0 && saldoPiutang < dpp) return "SUDAH_DIBAYAR";
  return "BELUM_DIBAYAR";
};

const normalizeBayarFakturRow = (item, index, page = 1, limit = 10) => {
  const dpp = Number(item?.dpp || 0);
  const ppn = Number(item?.ppn || 0);
  const totalInvoice = Number(
    firstValue(item, "total_invoice", "total_tagihan", "nominal_invoice") ??
    (dpp + ppn)
  ) || 0;
  const collectionsMenungguVerifikasi = Number(item?.collections_menunggu_verifikasi ?? 0) || 0;
  const collectionsTidakTerverifikasi = Number(item?.collections_tidak_terverifikasi ?? 0) || 0;
  const collectionsTerverifikasi = Number(item?.collections_terverifikasi ?? item?.collections ?? item?.total_dibayar ?? 0) || 0;
  // Saldo piutang hanya dikurangi pembayaran yang sudah terverifikasi.
  const collections = collectionsTerverifikasi;
  // const saldoPiutang = Math.max(0, totalInvoice - collectionsTerverifikasi);
  const saldoPiutang = totalInvoice - collectionsTerverifikasi;
  const status = normalizeStatus(item, saldoPiutang, dpp);
  const statusLunas = (saldoPiutang < 1 && saldoPiutang >= 0) ? "SUDAH_LUNAS" : "BELUM_LUNAS";
  const statusLunasLabel = (saldoPiutang < 1 && saldoPiutang >= 0) ? "Sudah Lunas" : "Belum Lunas";
  const collectionsBulanIni = Number(item?.collections_bulan_ini ?? 0) || 0;
  const targetBulanIni = Number(item?.target_bulan_ini ?? 0) || 0;
  const persentasePencapaian = targetBulanIni > 0
    ? (collectionsBulanIni / targetBulanIni) * 100
    : 0;

  return {
    ...item,
    id: item?.piutang_id ?? `${page}-${index}`,
    piutang_id: item?.piutang_id ?? null,
    no_faktur: item?.no_faktur || "-",
    no_billing: item?.no_billing || "-",
    customer: item?.customer || "",
    customer_id: item?.customer || "",
    nama_customer: item?.nama_customer || "-",
    petugas: item?.petugas || "-",
    nama_penagih: item?.petugas || "-",
    cabang: item?.cabang || "",
    nama_cabang: item?.nama_cabang || "-",
    principle: item?.principle || "",
    nama_principle: item?.nama_principle || "-",
    collections,
    collections_bulan_ini: collectionsBulanIni,
    target_bulan_ini: targetBulanIni,
    persentase_pencapaian: persentasePencapaian,
    collections_menunggu_verifikasi: collectionsMenungguVerifikasi,
    collections_tidak_terverifikasi: collectionsTidakTerverifikasi,
    collections_terverifikasi: collectionsTerverifikasi,
    total_dibayar: collectionsTerverifikasi,
    saldo_piutang: saldoPiutang,
    sisa_tagihan: saldoPiutang,
    posting_date: item?.posting_date || null,
    due_date: item?.jatuh_tempo || null,
    jatuh_tempo: item?.jatuh_tempo || null,
    sales: item?.sales || "-",
    status,
    status_label: status === "BELUM_DIBAYAR" ? "Belum Dibayar" : "Sudah Dibayar",
    status_lunas: statusLunas,
    status_lunas_label: statusLunasLabel,
  };
};

const getHistoryPembayaran = (item) => {
  const history = item?.h_pembayaran ?? item?.history_pembayaran ?? [];
  const result = [];

  const addHistory = (rows, source) => {
    if (!Array.isArray(rows)) return;
    rows.forEach((row, index) => {
      if (!row) return;
      const tanggal = firstValue(row, "tanggal_pembayaran", "tanggal_bayar", "tanggal", "payment_date", "created_at", "tgl_bayar");
      const nominal = firstValue(row, "nominal_bayar", "nominal_pembayaran", "nominal", "amount", "nominal_billing");
      const metode = source === "COD"
        ? "COD"
        : firstValue(row, "metode_pembayaran", "payment_method", "metode", "method") || "-";
      const statusVerifikasi = firstValue(row, "status_verifikasi", "verification_status", "status_verifikasi_pembayaran", "status") || "-";
      const tanggalVerifikasi = firstValue(row, "tanggal_verifikasi", "verification_date", "verified_at");
      const keterangan = firstValue(row, "keterangan") || "-";
      const created_by = firstValue(row, "created_by") || "-";
      const role_user = firstValue(row, "role_user") || "-";

      result.push({
        id: row?.id ?? row?.pembayaran_id ?? `${source}-${index}`,
        tanggal,
        nominal: Number(nominal || 0),
        metode,
        status_verifikasi: statusVerifikasi,
        tanggal_verifikasi: tanggalVerifikasi,
        keterangan,
        created_by,
        role_user,
        source,
      });
    });
  };

  if (Array.isArray(history)) {
    history.forEach((row, index) => {
      if (!row) return;

      const source = String(
        firstValue(row, "source", "asal", "jenis", "sumber", "table", "from") || ""
      ).toUpperCase();
      const metodeRow = String(
        firstValue(row, "metode_pembayaran", "metode", "payment_method", "method") || ""
      ).toUpperCase();

      if (source === "COD" || source === "D_COD" || metodeRow === "COD") {
        addHistory([row], "COD");
      } else {
        addHistory([row], "D_PEMBAYARAN");
      }
    });
  } else if (history && typeof history === "object") {
    addHistory(history?.d_cod, "COD");
    addHistory(history?.d_pembayaran, "D_PEMBAYARAN");
    addHistory(history?.cod, "COD");
    addHistory(history?.pembayaran, "D_PEMBAYARAN");

    if (result.length === 0 && Array.isArray(history?.data)) {
      history.data.forEach((row, index) => {
        const source = String(
          firstValue(row, "source", "asal", "jenis", "sumber", "table", "from") || ""
        ).toUpperCase();
        addHistory([row], source === "COD" || source === "D_COD" ? "COD" : "D_PEMBAYARAN");
      });
    }
  }

  return result;
};

const hasPendingVerifikasiPembayaran = (item) => {
  // Nilai Collections Menunggu Verifikasi berasal dari agregasi pembayaran
  // dan tetap harus memblokir Faktur Kembali meskipun detail verifikasi
  // tidak ikut dikirim pada response getDataBayarFaktur.
  const collectionsMenungguVerifikasi = Number(
    item?.collections_menunggu_verifikasi ??
    item?.collectionsMenungguVerifikasi ??
    0
  ) || 0;

  if (collectionsMenungguVerifikasi > 0) return true;

  const verifikasi = item?.verifikasiPembayaran;
  const rows = Array.isArray(verifikasi)
    ? verifikasi
    : verifikasi && typeof verifikasi === "object"
      ? [verifikasi]
      : [];

  return rows.some((row) => {
    const status = String(
      firstValue(
        row,
        "status_verifikasi",
        "status",
        "verification_status",
        "status_verifikasi_pembayaran"
      ) || ""
    )
      .trim()
      .toUpperCase()
      .replace(/[\s-]+/g, "_");

    return status === "MENUNGGU_VERIFIKASI";
  });
};

const getStatusVerifikasiTukar = (item) => {
  const raw = String(
    firstValue(item, "status_verifikasi_tukar", "status_verifikasi", "verifikasi_status") || ""
  ).toUpperCase();

  if (["DITERIMA", "SUDAH_DIVERIFIKASI", "VERIFIED"].includes(raw)) return "DITERIMA";
  if (["DITOLAK", "REJECTED"].includes(raw)) return "DITOLAK";
  if (["MENUNGGU_VERIFIKASI", "PENDING", "BELUM_DIVERIFIKASI"].includes(raw)) return "MENUNGGU_VERIFIKASI";
  return "";
};

const getDisplayInvoiceAmounts = (item) => {
  const dpp = Number(item?.dpp || 0);
  const ppn = Number(item?.ppn || 0);
  const pph = Number(item?.pph || 0);
  // Gunakan nilai total invoice dari API bila tersedia; fallback DPP + PPN.
  const totalInvoice = Number(
    firstValue(item, "total_invoice", "total_tagihan", "nominal_invoice") ??
    (dpp + ppn)
  ) || 0;

  const collectionsMenungguVerifikasi = Number(item?.collections_menunggu_verifikasi ?? 0) || 0;
  const collectionsTidakTerverifikasi = Number(item?.collections_tidak_terverifikasi ?? 0) || 0;
  const collectionsTerverifikasi = Number(item?.collections_terverifikasi ?? item?.collections ?? item?.total_dibayar ?? 0) || 0;
  const collections = collectionsTerverifikasi;
  // const saldoPiutang = Math.max(0, totalInvoice - collectionsTerverifikasi);
  const saldoPiutang = totalInvoice - collectionsTerverifikasi;

  return {
    dpp,
    ppn,
    pph,
    totalInvoice,
    collections,
    collectionsMenungguVerifikasi,
    collectionsTidakTerverifikasi,
    collectionsTerverifikasi,
    saldoPiutang,
  };
};

const FilterOption = (props) => (
  <selectComponents.Option {...props}>
    <input
      type="checkbox"
      checked={props.isSelected}
      readOnly
      className="checkbox checkbox-primary checkbox-xs mr-2"
    />
    {props.label}
  </selectComponents.Option>
);

const FilterMultiValue = () => null;

const FilterValueContainer = ({ children, ...props }) => {
  const selectedCount = props.getValue().length;

  return (
    <selectComponents.ValueContainer {...props}>
      {selectedCount > 0 ? `${selectedCount} dipilih` : children[0]}
      {children[1]}
    </selectComponents.ValueContainer>
  );
};

const filterSelectComponents = {
  Option: FilterOption,
  MultiValue: FilterMultiValue,
  ValueContainer: FilterValueContainer,
};

const filterSelectStyles = {
  control: (base, state) => ({
    ...base,
    minHeight: 36,
    borderRadius: 9999,
    borderColor: state.isFocused ? "#2563eb" : "#d1d5db",
    boxShadow: "none",
    fontSize: ".875rem",
    ":hover": {
      borderColor: "#2563eb",
    },
  }),
  valueContainer: (base) => ({
    ...base,
    padding: "0 10px",
  }),
  indicatorsContainer: (base) => ({
    ...base,
    height: 36,
  }),
  menu: (base) => ({
    ...base,
    zIndex: 50,
  }),
};

const getSelectedFilterOptions = (options, selectedValues) =>
  options.filter((option) => selectedValues.includes(option.value));


// =====================================================
// STATUS CONFIG
// =====================================================

const statusConfig = {

  BELUM_DIBAYAR: {
    label: "Belum Dibayar",
    icon: FaClock,
    className:
      "bg-amber-100 text-amber-700",
  },

  PARTIAL: {
    label: "Partial Payment",
    icon: FaCreditCard,
    className:
      "bg-orange-100 text-orange-700",
  },

  MENUNGGU_PEMBAYARAN: {
    label: "Menunggu Pembayaran",
    icon: FaMoneyBillWave,
    className:
      "bg-blue-100 text-blue-700",
  },

  SUDAH_DIBAYAR: {
    label: "Sudah Dibayar",
    icon: FaCheckCircle,
    className:
      "bg-green-100 text-green-700",
  },

};


// =====================================================
// COMPONENT
// =====================================================

const TableBayarFaktur = ({
  dimensionScreenW,
  check,
  loginAccess,
}) => {


  // ===================================================
  // STATE
  // ===================================================

  const location = useLocation();
  const notificationNoBilling = location.state?.no_billing || "";

  const canUseFakturPaymentAction = (item) =>
    loginAccess?.role_id !== "04" ||
    String(item?.status_verifikasi_faktur || "").toUpperCase() === "DITERIMA";

  const [allData, setAllData] = useState([]);
  const [summaryData, setSummaryData] = useState({
    total_faktur: 0,
    total_nominal_faktur: 0,
    belum_dibayar: 0,
    nominal_belum_dibayar: 0,
    total_data_menunggu_verifikasi: 0,
    total_collections_menunggu_verifikasi: 0,
    total_data_tidak_terverifikasi: 0,
    total_collections_tidak_terverifikasi: 0,
    total_data_terverifikasi: 0,
    total_collections_terverifikasi: 0,
    total_data_saldo_piutang: 0,
    total_saldo_piutang: 0,
    total_data_penerimaan_lain: 0,
    total_penerimaan_lain: 0,
  });
  const [totalData, setTotalData] = useState(0);
  const [totalPage, setTotalPage] = useState(0);
  const [keyword, setKeyword] = useState(notificationNoBilling);
  const [searchKeyword, setSearchKeyword] = useState(notificationNoBilling);
  const [filterCabang, setFilterCabang] = useState([]);
  const [filterCustomer, setFilterCustomer] = useState([]);
  const [selectedStatus, setSelectedStatus] = useState("ALL");
  const [selectedStatusVerifikasi, setSelectedStatusVerifikasi] = useState("ALL");
  const [filterStartDate, setFilterStartDate] = useState("");
  const [filterEndDate, setFilterEndDate] = useState("");
  const [filterPeriode, setFilterPeriode] = useState("");
  const [appliedFilters, setAppliedFilters] = useState(() => ({
    cabang: [],
    customer: [],
    status: "ALL",
    statusVerifikasi: "ALL",
    startDate: "",
    endDate: "",
    periode: "",
  }));
  const [customerOptions, setCustomerOptions] = useState([]);
  const [cabangOptions, setCabangOptions] = useState([]);
  const [bankOptions, setBankOptions] = useState([]);
  const [loadingCustomerOptions, setLoadingCustomerOptions] = useState(false);
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  const [selectedData, setSelectedData] =
    useState(null);

  const [selectedIds, setSelectedIds] =
    useState([]);

  const [expandedRows, setExpandedRows] =
    useState({});

  // History pembayaran pada tabel utama dimuat saat baris di-expand.
  const [historyPembayaranByBilling, setHistoryPembayaranByBilling] = useState({});
  const [loadingHistoryPembayaran, setLoadingHistoryPembayaran] = useState({});

  const [paymentMethod, setPaymentMethod] =
    useState("DIRECT_TRANSFER");

  const [nomorParkDokumenSAP, setNomorParkDokumenSAP] = useState("");
  const [namaBankPembayaran, setNamaBankPembayaran] = useState("");
  const [paymentNominalByInvoice, setPaymentNominalByInvoice] = useState({});

  const [dueDateGiro, setDueDateGiro] =
    useState("");

  // Tanggal khusus metode Menunggu Pembayaran
  const [plannedPaymentDate, setPlannedPaymentDate] =
    useState("");

  const [paymentFile, setPaymentFile] =
    useState(null);

  // Bukti serah terima kasir, khusus untuk metode pembayaran Cash.
  const [paymentKasirFile, setPaymentKasirFile] = useState(null);

  const [description, setDescription] =
    useState("");

  const [showPaymentModal, setShowPaymentModal] =
    useState(false);

  const [isSubmittingPayment, setIsSubmittingPayment] = useState(false);
  const paymentSubmitLock = useRef(false);

  // State Faktur Kembali
  const [showFakturKembaliModal, setShowFakturKembaliModal] = useState(false);
  const [fakturKembaliList, setFakturKembaliList] = useState([]);
  const [alasanFakturKembali, setAlasanFakturKembali] = useState("");
  const [modeVerifikasiFaktur, setModeVerifikasiFaktur] = useState(false);
  const [aksiVerifikasiFaktur, setAksiVerifikasiFaktur] = useState(null);
  const [loadingFakturKembali, setLoadingFakturKembali] = useState(false);

  // State modal History Penugasan
  const [showHistoryPenugasanModal, setShowHistoryPenugasanModal] = useState(false);
  const [selectedHistoryFaktur, setSelectedHistoryFaktur] = useState(null);
  const [historyPenugasanData, setHistoryPenugasanData] = useState([]);
  const [loadingHistoryPenugasan, setLoadingHistoryPenugasan] = useState(false);

  // State untuk modal Penerimaan Lain
  const [showPenerimaanLainModal, setShowPenerimaanLainModal] = useState(false);
  const [penerimaanNominal, setPenerimaanNominal] = useState("");
  const [penerimaanDocumentNumber, setPenerimaanDocumentNumber] = useState("");
  const [penerimaanTanggal, setPenerimaanTanggal] = useState(new Date().toISOString().slice(0, 10));
  const [penerimaanMetode, setPenerimaanMetode] = useState("DIRECT_TRANSFER");
  const [penerimaanNamaBank, setPenerimaanNamaBank] = useState("");
  const [penerimaanBukti, setPenerimaanBukti] = useState(null);
  const [penerimaanKeterangan, setPenerimaanKeterangan] = useState("");
  const [isSubmittingPenerimaan, setIsSubmittingPenerimaan] = useState(false);

  // ===================================================
  // STATE MODAL BIAYA LAIN
  // ===================================================
  const [showBiayaLainModal, setShowBiayaLainModal] = useState(false);
  const [biayaNomorDokumenSAP, setBiayaNomorDokumenSAP] = useState("");
  const [biayaNominal, setBiayaNominal] = useState("");
  const [biayaCabang, setBiayaCabang] = useState(null);
  const [biayaCustomer, setBiayaCustomer] = useState(null);
  const [biayaBilling, setBiayaBilling] = useState(null);
  const [biayaCustomerOptions, setBiayaCustomerOptions] = useState([]);
  const [biayaBillingOptions, setBiayaBillingOptions] = useState([]);
  const [loadingBiayaCustomer, setLoadingBiayaCustomer] = useState(false);
  const [loadingBiayaBilling, setLoadingBiayaBilling] = useState(false);
  const [isSubmittingBiayaLain, setIsSubmittingBiayaLain] = useState(false);
  const [showRiwayatPenerimaanLain, setShowRiwayatPenerimaanLain] = useState(false);
  const [loadingRiwayatPenerimaanLain, setLoadingRiwayatPenerimaanLain] = useState(false);
  const [riwayatPenerimaanLain, setRiwayatPenerimaanLain] = useState([]);
  const [totalPenerimaanLain, setTotalPenerimaanLain] = useState(0);
  const [expandedRiwayatAlokasi, setExpandedRiwayatAlokasi] = useState({});
  const [dataRiwayatAlokasi, setDataRiwayatAlokasi] = useState({});
  const [loadingRiwayatAlokasi, setLoadingRiwayatAlokasi] = useState({});
  const [currentPagePenerimaanLain, setCurrentPagePenerimaanLain] = useState(1);
  const [perPagePenerimaanLain, setPerPagePenerimaanLain] = useState(10);
  const [totalDataPenerimaanLain, setTotalDataPenerimaanLain] = useState(0);
  const [totalHalamanPenerimaanLain, setTotalHalamanPenerimaanLain] = useState(0);
  const [keywordPenerimaanLain, setKeywordPenerimaanLain] = useState("");
  const [searchKeywordPenerimaanLain, setSearchKeywordPenerimaanLain] = useState("");
  const [showModalAlokasiPenerimaanLain, setShowModalAlokasiPenerimaanLain] = useState(false);
  const [selectedPenerimaanAlokasi, setSelectedPenerimaanAlokasi] = useState(null);
  const [noBillingAlokasi, setNoBillingAlokasi] = useState("");
  const [stepAlokasiPenerimaan, setStepAlokasiPenerimaan] = useState(1);
  const [cabangAlokasiPenerimaan, setCabangAlokasiPenerimaan] = useState(null);
  const [customerOptionsAlokasi, setCustomerOptionsAlokasi] = useState([]);
  const [loadingCustomerAlokasi, setLoadingCustomerAlokasi] = useState(false);
  const [customerAlokasiPenerimaan, setCustomerAlokasiPenerimaan] = useState([]);
  const [billingOptionsAlokasi, setBillingOptionsAlokasi] = useState([]);
  const [selectedBillingAlokasi, setSelectedBillingAlokasi] = useState([]);
  const [searchBillingAlokasi, setSearchBillingAlokasi] = useState("");
  const [loadingBillingAlokasi, setLoadingBillingAlokasi] = useState(false);
  const [isSubmittingAlokasiPenerimaanLain, setIsSubmittingAlokasiPenerimaanLain] = useState(false);

  // State khusus alokasi Partial Payment di Modal Bayar Faktur
  const [paymentAllocationMode, setPaymentAllocationMode] =
    useState("MANUAL");

  const [paymentAllocation, setPaymentAllocation] =
    useState({});

  const [paymentPartialAmount, setPaymentPartialAmount] =
    useState("");

  const [showPaymentAllocation, setShowPaymentAllocation] =
    useState(false);



  // ===================================================
  // PARTIAL PAYMENT STATE
  // ===================================================

  const [
    showPartialPaymentModal,
    setShowPartialPaymentModal
  ] = useState(false);

  const [
    partialPaymentAmount,
    setPartialPaymentAmount
  ] = useState("");

  // Bukti pembayaran wajib untuk transaksi Partial Payment.
  const [partialPaymentFile, setPartialPaymentFile] = useState(null);

  // Metode pemilihan/alokasi faktur: MANUAL atau SYSTEM.
  const [
    partialPaymentMethod,
    setPartialPaymentMethod
  ] = useState("MANUAL");

  // Metode pembayaran yang dipilih pada modal Partial Payment.
  const [partialPaymentPaymentMethod, setPartialPaymentPaymentMethod] =
    useState("DIRECT_TRANSFER");

  const [partialNomorParkDokumenSAP, setPartialNomorParkDokumenSAP] =
    useState("");
  const [partialNamaBankPembayaran, setPartialNamaBankPembayaran] = useState("");

  const [
    partialSelectedIds,
    setPartialSelectedIds
  ] = useState([]);

  const [
    partialAllocation,
    setPartialAllocation
  ] = useState([]);

  const [
    selectedCustomerId,
    setSelectedCustomerId
  ] = useState("");

  const [
    partialInvoiceData,
    setPartialInvoiceData
  ] = useState([]);

  const [isSubmittingPartialPayment, setIsSubmittingPartialPayment] = useState(false);


  // ===================================================
  // Opsi customer Partial Payment terpisah dari filter Cabang di halaman utama.
  // ===================================================

  // Opsi customer Partial Payment menggunakan data halaman utama yang sudah dimuat.
  // Tidak melakukan request getDataBayarFaktur tambahan.
  const partialCustomerOptions = useMemo(() => {
    const map = new Map();

    allData.forEach((item) => {
      const value = item?.customer_id ?? item?.customer;
      if (value === null || value === undefined || String(value).trim() === "") return;

      const key = String(value);
      if (!map.has(key)) {
        map.set(key, {
          label: `${item?.nama_customer || key} - ${key}`,
          value,
          customer_id: value,
          nama_customer: item?.nama_customer || key,
          jumlah_faktur: 0,
          total_saldo_piutang: 0,
        });
      }

      const customer = map.get(key);
      customer.jumlah_faktur += 1;
      customer.total_saldo_piutang += Number(item?.saldo_piutang ?? item?.sisa_tagihan ?? 0);
    });

    return Array.from(map.values());
  }, [allData]);

  // ===================================================
  // API DATA + FILTER
  // ===================================================

  const getReferensi = async () => {
    try {
      const refCabang = await storeSchema.actions.getReferensiByJenis("cabang_id");
      if (refCabang?.status === true) {
        setCabangOptions((refCabang?.data || []).map((item) => ({ label: item?.ur_ref, value: item?.kd_ref })));
      }

      const refBank = await storeSchema.actions.getReferensiByJenis("bank");
      if (refBank?.status === true) {
        setBankOptions((refBank?.data || []).map((item) => ({
          label: item?.ur_ref,
          value: item?.kd_ref,
        })));
      }
      const refBankBpd = loginAccess?.cabang_id === '2000' ? await storeSchema.actions.getReferensiByJenis("bank_bpd") : await storeSchema.actions.getSubReferensiByJenis("bank_bpd", loginAccess?.cabang_id);
      if (refBankBpd?.status === true) {
        setBankOptions((prev) => [
          ...prev,
          ...(refBankBpd?.data || []).map((item) => ({
            label: item?.ur_ref,
            value: item?.kd_ref,
          })),
        ]);
      }
    } catch (error) {
      console.error("ERROR GET REFERENSI CABANG:", error);
    }
  };

  // Customer baru diambil setelah cabang dipilih. Data customer difilter
  // berdasarkan cabang menggunakan API getDataPelanggan, sama seperti modul Piutang.
  useEffect(() => {
    let isMounted = true;

    const getCustomerByCabang = async () => {
      if (!filterCabang.length) {
        setCustomerOptions([]);
        setFilterCustomer([]);
        setLoadingCustomerOptions(false);
        return;
      }

      try {
        setLoadingCustomerOptions(true);
        const res = await storeSchema.actions.getDataPelanggan({
          page: 1,
          limit: 9999,
          cabang_id: filterCabang,
        });

        if (res?.status !== true) {
          throw new Error(res?.message || "Gagal mengambil data customer");
        }

        const responseData = res?.data;
        const listData = Array.isArray(responseData)
          ? responseData
          : responseData?.list_data || responseData?.data || responseData?.rows || [];

        const currentStats = new Map();
        allData.forEach((item) => {
          const key = String(item?.customer_id ?? item?.customer ?? "");
          if (!key) return;
          const stats = currentStats.get(key) || { jumlah_faktur: 0, total_saldo_piutang: 0 };
          stats.jumlah_faktur += 1;
          stats.total_saldo_piutang += Number(item?.saldo_piutang ?? item?.sisa_tagihan ?? 0);
          currentStats.set(key, stats);
        });

        const mappedOptions = listData
          .map((item) => {
            const customerId = item?.kode_customer ?? item?.customer ?? item?.customer_id;
            if (customerId === null || customerId === undefined || String(customerId).trim() === "") return null;
            const name = item?.name ?? item?.nama_customer ?? item?.nama ?? "";
            const stats = currentStats.get(String(customerId)) || {};
            return {
              label: `${customerId}${name ? ` - ${name}` : ""}`,
              value: customerId,
              customer_id: customerId,
              nama_customer: name || String(customerId),
              jumlah_faktur: Number(stats.jumlah_faktur || 0),
              total_saldo_piutang: Number(stats.total_saldo_piutang || 0),
            };
          })
          .filter(Boolean);

        if (isMounted) {
          setCustomerOptions(mappedOptions);
          setFilterCustomer((prev) => prev.filter((value) =>
            mappedOptions.some((option) => String(option.value) === String(value))
          ));
        }
      } catch (error) {
        console.error("ERROR GET CUSTOMER BERDASARKAN CABANG:", error);
        if (isMounted) {
          setCustomerOptions([]);
          setFilterCustomer([]);
          await swal.error(error?.message || "Gagal mengambil data customer");
        }
      } finally {
        if (isMounted) setLoadingCustomerOptions(false);
      }
    };

    getCustomerByCabang();
    return () => { isMounted = false; };
  }, [filterCabang]);

  // Riwayat Penerimaan Lain dengan pagination dari backend.
  const openRiwayatPenerimaanLain = async (
    page = 1,
    limit = perPagePenerimaanLain,
    shouldOpen = true,
    keywordOverride = searchKeywordPenerimaanLain
  ) => {
    if (shouldOpen) setShowRiwayatPenerimaanLain(true);
    setExpandedRiwayatAlokasi({});
    setDataRiwayatAlokasi({});
    setLoadingRiwayatPenerimaanLain(true);
    try {
      const res = await storeSchema.actions.getDataPenerimaanLain({
        page,
        limit,
        keyword: keywordOverride,
      });
      if (res?.status !== true) throw new Error(res?.message || "Gagal mengambil riwayat Penerimaan Lain");
      const responseData = res?.data || {};
      const list = Array.isArray(responseData?.list_data) ? responseData.list_data : [];
      const totalData = Number(responseData?.total_data ?? list.length);
      const totalHalaman = Number(responseData?.total_halaman ?? Math.ceil(totalData / limit));
      setRiwayatPenerimaanLain(list);
      setTotalDataPenerimaanLain(totalData);
      setTotalHalamanPenerimaanLain(totalHalaman);
      setCurrentPagePenerimaanLain(Number(responseData?.page ?? page));
      setTotalPenerimaanLain(list.reduce((sum, item) => sum + Number(item?.nominal_bayar ?? item?.nominal_pembayaran ?? item?.nominal ?? 0), 0));
    } catch (error) {
      console.error("ERROR GET RIWAYAT PENERIMAAN LAIN:", error);
      setRiwayatPenerimaanLain([]);
      setTotalPenerimaanLain(0);
      setTotalDataPenerimaanLain(0);
      setTotalHalamanPenerimaanLain(0);
      await swal.error(error?.message || "Gagal mengambil riwayat Penerimaan Lain");
    } finally {
      setLoadingRiwayatPenerimaanLain(false);
    }
  };

  // Detail alokasi dimuat dari API ketika baris riwayat di-expand.
  const toggleRiwayatAlokasi = async (item) => {
    const penerimaanId = item?.penerimaan_lain_id ?? item?.id ?? item?.pembayaran_id;
    if (penerimaanId === null || penerimaanId === undefined || penerimaanId === "") {
      await swal.error("ID Penerimaan Lain tidak ditemukan.");
      return;
    }

    const key = String(penerimaanId);
    if (expandedRiwayatAlokasi[key]) {
      setExpandedRiwayatAlokasi((prev) => ({ ...prev, [key]: false }));
      return;
    }

    setExpandedRiwayatAlokasi((prev) => ({ ...prev, [key]: true }));
    setLoadingRiwayatAlokasi((prev) => ({ ...prev, [key]: true }));

    try {
      const res = await storeSchema.actions.getDataBayarFaktur({
        page: 1,
        limit: 20,
        keyword: "",
        sales_office: "ALL",
        customer: "ALL",
        status: "ALL",
        status_verifikasi: "ALL",
        start_date: "",
        end_date: "",
        penerimaan_lain_id: penerimaanId,
      });

      if (res?.status !== true) {
        throw new Error(res?.message || "Gagal mengambil riwayat alokasi.");
      }

      const responseData = res?.data;
      const rows = Array.isArray(responseData)
        ? responseData
        : Array.isArray(responseData?.list_data)
          ? responseData.list_data
          : [];

      setDataRiwayatAlokasi((prev) => ({ ...prev, [key]: rows }));
    } catch (error) {
      console.error("ERROR RIWAYAT ALOKASI PENERIMAAN LAIN:", error);
      setExpandedRiwayatAlokasi((prev) => ({ ...prev, [key]: false }));
      await swal.error(error?.message || "Gagal mengambil riwayat alokasi.");
    } finally {
      setLoadingRiwayatAlokasi((prev) => ({ ...prev, [key]: false }));
    }
  };

  const handleOpenRiwayatPenerimaanLain = () => {
    setCurrentPagePenerimaanLain(1);
    openRiwayatPenerimaanLain(1, perPagePenerimaanLain, true);
  };

  const handlePageChangePenerimaanLain = (event) => {
    openRiwayatPenerimaanLain(event.selected + 1, perPagePenerimaanLain, false, searchKeywordPenerimaanLain);
  };

  const handlePerPagePenerimaanLain = (event) => {
    const nextLimit = Number(event.target.value) || 10;
    setPerPagePenerimaanLain(nextLimit);
    setCurrentPagePenerimaanLain(1);
    openRiwayatPenerimaanLain(1, nextLimit, false, searchKeywordPenerimaanLain);
  };

  const handleSearchPenerimaanLain = () => {
    const nextKeyword = keywordPenerimaanLain.trim();
    setSearchKeywordPenerimaanLain(nextKeyword);
    setCurrentPagePenerimaanLain(1);
    openRiwayatPenerimaanLain(1, perPagePenerimaanLain, false, nextKeyword);
  };

  const openModalAlokasiPenerimaanLain = (item) => {
    setSelectedPenerimaanAlokasi(item);
    setNoBillingAlokasi("");
    setStepAlokasiPenerimaan(1);
    setCabangAlokasiPenerimaan(null);
    setCustomerOptionsAlokasi([]);
    setCustomerAlokasiPenerimaan([]);
    setBillingOptionsAlokasi([]);
    setSelectedBillingAlokasi([]);
    setSearchBillingAlokasi("");
    setShowModalAlokasiPenerimaanLain(true);
  };

  const closeModalAlokasiPenerimaanLain = () => {
    if (isSubmittingAlokasiPenerimaanLain) return;
    setShowModalAlokasiPenerimaanLain(false);
    setSelectedPenerimaanAlokasi(null);
    setNoBillingAlokasi("");
    setStepAlokasiPenerimaan(1);
    setCabangAlokasiPenerimaan(null);
    setCustomerOptionsAlokasi([]);
    setCustomerAlokasiPenerimaan([]);
    setBillingOptionsAlokasi([]);
    setSelectedBillingAlokasi([]);
    setSearchBillingAlokasi("");
  };

  const loadCustomerAlokasiPenerimaan = async (cabangId) => {
    setCabangAlokasiPenerimaan(cabangId || null);
    setCustomerAlokasiPenerimaan([]);
    setCustomerOptionsAlokasi([]);
    setBillingOptionsAlokasi([]);
    setSelectedBillingAlokasi([]);
    if (cabangId === null || cabangId === undefined || String(cabangId).trim() === "") return;

    try {
      setLoadingCustomerAlokasi(true);
      const res = await storeSchema.actions.getDataPelanggan({
        page: 1,
        limit: 9999,
        cabang_id: [cabangId],
      });
      if (res?.status !== true) throw new Error(res?.message || "Gagal mengambil customer berdasarkan cabang");
      const responseData = res?.data;
      const rows = Array.isArray(responseData)
        ? responseData
        : responseData?.list_data || responseData?.data || responseData?.rows || [];
      const unique = new Map();
      rows.forEach((item) => {
        const customerId = item?.kode_customer ?? item?.customer ?? item?.customer_id;
        if (customerId === null || customerId === undefined || String(customerId).trim() === "") return;
        const key = String(customerId);
        if (unique.has(key)) return;
        const name = item?.name ?? item?.nama_customer ?? item?.nama ?? "";
        unique.set(key, {
          value: customerId,
          customer_id: customerId,
          nama_customer: name || key,
          label: `${customerId}${name ? ` - ${name}` : ""}`,
        });
      });
      setCustomerOptionsAlokasi(Array.from(unique.values()));
    } catch (error) {
      console.error("ERROR GET CUSTOMER ALOKASI PENERIMAAN:", error);
      await swal.error(error?.message || "Gagal mengambil customer berdasarkan cabang.");
    } finally {
      setLoadingCustomerAlokasi(false);
    }
  };

  const loadBillingAlokasiPenerimaan = async () => {
    const customerIds = customerAlokasiPenerimaan.map((item) => item.value);
    if (cabangAlokasiPenerimaan === null || cabangAlokasiPenerimaan === undefined || String(cabangAlokasiPenerimaan).trim() === "") {
      await swal.error("Pilih satu cabang terlebih dahulu.");
      return;
    }
    if (!customerIds.length) {
      await swal.error("Pilih minimal satu customer terlebih dahulu.");
      return;
    }

    try {
      setLoadingBillingAlokasi(true);

      // Ambil billing langsung dari API berdasarkan cabang dan seluruh customer terpilih.
      const res = await storeSchema.actions.getDataBayarFaktur({
        page: 1,
        limit: 9999,
        keyword: "",
        sales_office: [cabangAlokasiPenerimaan],
        customer: customerIds,
        status: "ALL",
        status_verifikasi: "ALL",
        start_date: "",
        end_date: "",
      });

      if (res?.status !== true) {
        throw new Error(res?.message || "Gagal mengambil data billing customer.");
      }

      const responseData = res?.data;
      const rows = Array.isArray(responseData)
        ? responseData
        : Array.isArray(responseData?.list_data)
          ? responseData.list_data
          : [];

      const uniqueBilling = new Map();
      rows.forEach((rawItem, index) => {
        const item = normalizeBayarFakturRow(rawItem, index, 1, 9999);
        const billing = String(item?.no_billing ?? "").trim();
        if (!billing || billing === "-") return;

        const customerId = item?.customer_id ?? item?.customer;
        if (!customerIds.some((id) => String(id) === String(customerId))) return;

        const saldo = Number(item?.saldo_piutang ?? item?.sisa_tagihan ?? 0);
        // Tampilkan hanya billing yang masih memiliki saldo piutang.
        if (saldo <= 0) return;

        if (!uniqueBilling.has(billing)) {
          uniqueBilling.set(billing, {
            value: billing,
            label: `${billing} - ${item?.nama_customer || customerId || "Customer"} - ${formatRupiah(saldo)}`,
            no_billing: billing,
            customer_id: customerId,
            nama_customer: item?.nama_customer || String(customerId || ""),
            saldo_piutang: saldo,
            row_id: item?.piutang_id ?? item?.id ?? index,
          });
        }
      });

      const options = Array.from(uniqueBilling.values());
      setBillingOptionsAlokasi(options);
      setSelectedBillingAlokasi([]);
      setSearchBillingAlokasi("");

      // Tetap di step pilih cabang/customer jika API tidak menemukan billing.
      if (!options.length) {
        await swal.error("Tidak ditemukan billing untuk customer yang dipilih.");
        return;
      }

      setStepAlokasiPenerimaan(2);
    } catch (error) {
      console.error("ERROR GET BILLING ALOKASI PENERIMAAN:", error);
      await swal.error(error?.message || "Gagal mengambil data billing customer.");
    } finally {
      setLoadingBillingAlokasi(false);
    }
  };

  // =====================================================
  // HITUNG ALOKASI PENERIMAAN SESUAI SISA PENERIMAAN
  // Default nominal per billing mengikuti sisa penerimaan yang tersedia,
  // dengan batas maksimal sebesar saldo piutang billing tersebut.
  // =====================================================
  const getPerhitunganAlokasiPenerimaan = () => {
    const nominalPenerimaan = Number(
      selectedPenerimaanAlokasi?.sisa_penerimaan ?? 0
    ) || 0;

    let totalAlokasiBerjalan = 0;

    const hasil = selectedBillingAlokasi.map((item, index) => {
      const saldoPiutang = Number(item?.saldo_piutang || 0);
      const sisaPenerimaanSebelum = Math.max(
        0,
        nominalPenerimaan - totalAlokasiBerjalan
      );
      const nominalDefault = Math.min(saldoPiutang, sisaPenerimaanSebelum);
      const nominalAlokasi = Number(
        item?.nominal_alokasi ?? nominalDefault
      ) || 0;
      const sisaPiutang = Math.max(0, saldoPiutang - nominalAlokasi);

      totalAlokasiBerjalan += nominalAlokasi;

      return {
        ...item,
        urutan: index + 1,
        saldo_piutang: saldoPiutang,
        nominal_alokasi: nominalAlokasi,
        sisa_piutang: sisaPiutang,
        sisa_penerimaan_setelah: Math.max(
          0,
          nominalPenerimaan - totalAlokasiBerjalan
        ),
      };
    });

    const totalAlokasi = hasil.reduce(
      (sum, item) => sum + item.nominal_alokasi,
      0
    );

    return {
      nominalPenerimaan,
      totalAlokasi,
      sisaPenerimaan: nominalPenerimaan - totalAlokasi,
      hasil,
    };
  };

  const handleSubmitAlokasiPenerimaanLain = async () => {
    const pembayaranId =
      selectedPenerimaanAlokasi?.id ??
      selectedPenerimaanAlokasi?.penerimaan_lain_id;

    const perhitungan = getPerhitunganAlokasiPenerimaan();
    const billings = perhitungan.hasil.filter(
      (item) => item.nominal_alokasi > 0
    );

    if (!pembayaranId) {
      await swal.error("ID Penerimaan tidak ditemukan.");
      return;
    }

    if (!billings.length) {
      await swal.error("Pilih minimal satu billing untuk dialokasikan.");
      return;
    }

    const billingInvalid = billings.find(
      (item) =>
        item.nominal_alokasi <= 0 ||
        item.nominal_alokasi > Number(item.saldo_piutang || 0)
    );

    if (billingInvalid) {
      await swal.error(
        `Nominal alokasi billing ${billingInvalid.no_billing || billingInvalid.value} harus lebih dari 0 dan tidak boleh melebihi saldo piutang.`
      );
      return;
    }

    if (perhitungan.nominalPenerimaan <= 0) {
      await swal.error("Sisa penerimaan sudah tidak tersedia untuk dialokasikan.");
      return;
    }

    if (perhitungan.totalAlokasi > perhitungan.nominalPenerimaan) {
      await swal.error(
        `Total alokasi ${formatRupiah(perhitungan.totalAlokasi)} tidak boleh melebihi sisa penerimaan ${formatRupiah(perhitungan.nominalPenerimaan)}.`
      );
      return;
    }

    try {
      setIsSubmittingAlokasiPenerimaanLain(true);

      // Endpoint menerima satu no_billing per request.
      // Urutan request mengikuti urutan checklist dan sisa penerimaan
      // dikirim setelah nominal alokasi billing tersebut dikurangkan.
      for (const billing of billings) {
        const res = await storeSchema.actions.alokasiPenerimaanLain({
          penerimaan_lain_id: pembayaranId,
          no_billing: billing.no_billing || billing.value,
          nominal_bayar: billing.nominal_alokasi,
          sisa_penerimaan: billing.sisa_penerimaan_setelah,
        });

        if (res?.status !== true) {
          throw new Error(
            res?.message ||
            `Gagal melakukan alokasi billing ${billing.no_billing || billing.value}.`
          );
        }
      }

      await swal.success(
        `${billings.length} billing berhasil diproses. Sisa penerimaan: ${formatRupiah(perhitungan.sisaPenerimaan)}.`
      );

      setShowModalAlokasiPenerimaanLain(false);
      setSelectedPenerimaanAlokasi(null);
      setNoBillingAlokasi("");
      setStepAlokasiPenerimaan(1);
      setCustomerAlokasiPenerimaan([]);
      setBillingOptionsAlokasi([]);
      setSelectedBillingAlokasi([]);

      await openRiwayatPenerimaanLain(
        currentPagePenerimaanLain,
        perPagePenerimaanLain,
        false,
        searchKeywordPenerimaanLain
      );
      await getDataBayarFaktur();
    } catch (error) {
      console.error("ERROR ALOKASI PENERIMAAN LAIN:", error);
      await swal.error(
        error?.message || "Gagal melakukan alokasi penerimaan lain."
      );
    } finally {
      setIsSubmittingAlokasiPenerimaanLain(false);
    }
  };

  const getDataBayarFaktur = async () => {
    try {
      setLoading(true);
      const payload = {
        page: currentPage,
        limit: perPage,
        keyword: searchKeyword,
        sales_office: appliedFilters.cabang.length ? appliedFilters.cabang : "ALL",
        customer: appliedFilters.customer.length ? appliedFilters.customer : "ALL",
        status: appliedFilters.status,
        status_verifikasi: appliedFilters.statusVerifikasi,
        start_date: appliedFilters.startDate,
        end_date: appliedFilters.endDate,
        periode: appliedFilters.periode,
      };
      const res = await storeSchema.actions.getDataBayarFaktur(payload);
      if (res?.status !== true) throw new Error(res?.message || "Gagal mengambil data Bayar Faktur");
      const responseData = res?.data || {};
      const list = responseData?.list_data || [];
      const normalized = list.map((item, index) => normalizeBayarFakturRow(item, index, currentPage, perPage));
      setAllData(normalized);
      setSelectedIds([]);
      setExpandedRows({});
      const totalDataResponse = Number(responseData?.total_data || 0);
      setTotalData(totalDataResponse);
      setTotalPage(Number(responseData?.total_halaman || Math.ceil(totalDataResponse / perPage) || 0));
      const summary = responseData?.summary || {};
      setSummaryData({
        total_faktur: Number(summary?.total_faktur ?? totalDataResponse),
        total_nominal_faktur: Number(summary?.total_nominal_faktur ?? 0),

        belum_dibayar: Number(summary?.belum_dibayar ?? 0),
        nominal_belum_dibayar: Number(summary?.nominal_belum_dibayar ?? 0),

        total_data_menunggu_verifikasi: Number(
          summary?.total_data_menunggu_verifikasi ?? 0
        ),
        total_collections_menunggu_verifikasi: Number(
          summary?.total_collections_menunggu_verifikasi ?? 0
        ),

        total_data_tidak_terverifikasi: Number(
          summary?.total_data_tidak_terverifikasi ?? 0
        ),
        total_collections_tidak_terverifikasi: Number(
          summary?.total_collections_tidak_terverifikasi ?? 0
        ),

        total_data_terverifikasi: Number(
          summary?.total_data_terverifikasi ?? 0
        ),
        total_collections_terverifikasi: Number(
          summary?.total_collections_terverifikasi ?? 0
        ),

        total_data_saldo_piutang: Number(
          summary?.total_data_saldo_piutang ?? 0
        ),
        total_saldo_piutang: Number(summary?.total_saldo_piutang ?? 0),

        total_data_penerimaan_lain: Number(
          responseData?.penerimaan_lain?.total_data ??
          responseData?.penerimaan_lain?.total_data_penerimaan_lain ??
          summary?.total_data_penerimaan_lain ?? 0
        ),
        total_penerimaan_lain: Number(
          responseData?.penerimaan_lain?.total_nominal ??
          responseData?.penerimaan_lain?.total ??
          summary?.total_penerimaan_lain ??
          summary?.penerimaan_lain?.total_nominal ?? 0
        ),
      });
    } catch (error) {
      console.error("ERROR GET DATA BAYAR FAKTUR:", error);
      setAllData([]);
      setTotalData(0);
      setTotalPage(0);
      setSummaryData({
        total_faktur: 0, total_nominal_faktur: 0,
        belum_dibayar: 0, nominal_belum_dibayar: 0,
        total_data_menunggu_verifikasi: 0, total_collections_menunggu_verifikasi: 0,
        total_data_tidak_terverifikasi: 0, total_collections_tidak_terverifikasi: 0,
        total_data_terverifikasi: 0, total_collections_terverifikasi: 0,
        total_data_saldo_piutang: 0, total_saldo_piutang: 0,
        total_data_penerimaan_lain: 0, total_penerimaan_lain: 0,
      });
      await swal.error(error?.message || "Gagal mengambil data Bayar Faktur");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getReferensi();
  }, []);

  useEffect(() => {
    getDataBayarFaktur();
  }, [currentPage, perPage, searchKeyword, appliedFilters]);

  const applyFilter = () => {
    setCurrentPage(1);
    setAppliedFilters({
      cabang: filterCabang,
      customer: filterCustomer,
      status: selectedStatus,
      statusVerifikasi: selectedStatusVerifikasi,
      startDate: filterStartDate,
      endDate: filterEndDate,
      periode: filterPeriode,
    });
  };

  const handleSearch = () => {
    setCurrentPage(1);
    setSearchKeyword(keyword.trim());
  };

  const resetFilter = () => {
    setKeyword("");
    setSearchKeyword("");
    setFilterCabang([]);
    setFilterCustomer([]);
    setSelectedStatus("ALL");
    setSelectedStatusVerifikasi("ALL");
    setFilterStartDate("");
    setFilterEndDate("");
    setFilterPeriode("");
    setAppliedFilters({
      cabang: [],
      customer: [],
      status: "ALL",
      statusVerifikasi: "ALL",
      startDate: "",
      endDate: "",
      periode: "",
    });
    setCurrentPage(1);
  };

  const handleRefresh = () => {
    if (currentPage === 1) getDataBayarFaktur();
    else setCurrentPage(1);
  };

  // ===================================================
  // PAGINATION
  // ===================================================

  const filteredData = allData;
  const paginatedData = allData;
  const totalDataLocal = totalData;
  const totalPageLocal = totalPage;

  // ===================================================
  // SELECT CHECKBOX
  // ===================================================

  const isPayableInvoice = (item) => {
    const saldoPiutang = Number(
      item?.saldo_piutang ?? item?.sisa_tagihan ?? 0
    );
    return Number.isFinite(saldoPiutang) && saldoPiutang > 0;
  };

  const isSelectableInvoice = (item) => {
    return (
      isPayableInvoice(item) ||
      getStatusVerifikasiTukar(item) === "MENUNGGU_VERIFIKASI"
    );
  };

  const selectedPayableInvoiceList = allData.filter(
    (item) =>
      selectedIds.includes(item.id) &&
      canUseFakturPaymentAction(item) &&
      isPayableInvoice(item)
  );

  const selectedFakturKembaliActionList = allData.filter(
    (item) =>
      selectedIds.includes(item.id) &&
      canUseFakturPaymentAction(item) &&
      !hasPendingVerifikasiPembayaran(item)
  );

  const selectedVerifikasiFakturList = allData.filter(
    (item) =>
      selectedIds.includes(item.id) &&
      getStatusVerifikasiTukar(item) === "MENUNGGU_VERIFIKASI"
  );

  const handleSelectOne = (
    id
  ) => {

    const item = paginatedData.find(
      row => row.id === id
    );

    if (!item || !isSelectableInvoice(item)) {
      return;
    }

    setSelectedIds(
      prev => {

        if (
          prev.includes(id)
        ) {

          return prev.filter(
            x =>
              x !== id
          );

        }

        return [
          ...prev,
          id,
        ];

      }
    );

  };


  // ===================================================
  // SELECT ALL
  // ===================================================

  const currentPageSelectableIds =
    paginatedData
      .filter(isSelectableInvoice)
      .map(
        item =>
          item.id
      );


  const isAllSelected =
    currentPageSelectableIds.length >
    0 &&
    currentPageSelectableIds.every(
      id =>
        selectedIds.includes(id)
    );


  const handleSelectAll = () => {

    if (
      isAllSelected
    ) {

      setSelectedIds(
        prev =>
          prev.filter(
            id =>
              !currentPageSelectableIds.includes(
                id
              )
          )
      );

    } else {

      setSelectedIds(
        prev => [

          ...new Set([
            ...prev,
            ...currentPageSelectableIds,
          ]),

        ]
      );

    }

  };


  // ===================================================
  // EXPAND HISTORY PEMBAYARAN
  // ===================================================

  const toggleHistoryPembayaran = async (item) => {
    const id = item?.id;
    const noBilling = String(item?.no_billing || "").trim();

    if (!id) return;

    // Jika sedang terbuka, cukup tutup tanpa memanggil API.
    if (expandedRows[id]) {
      setExpandedRows((prev) => ({
        ...prev,
        [id]: false,
      }));
      return;
    }

    if (!noBilling || noBilling === "-") {
      await swal.error("No Billing tidak ditemukan.");
      return;
    }

    setExpandedRows((prev) => ({
      ...prev,
      [id]: true,
    }));

    // Gunakan cache berdasarkan no_billing agar billing yang sama
    // tidak perlu meminta history berulang kali.
    // if (Object.prototype.hasOwnProperty.call(historyPembayaranByBilling, noBilling)) {
    //   return;
    // }

    if (loadingHistoryPembayaran[noBilling]) return;

    try {
      setLoadingHistoryPembayaran((prev) => ({
        ...prev,
        [noBilling]: true,
      }));

      const res = await storeSchema.actions.getHistoryPembayaran({
        no_billing: noBilling,
      });

      if (res?.status !== true) {
        throw new Error(res?.message || "Gagal mengambil history pembayaran.");
      }

      const responseData = res?.data;
      const historyRaw =
        responseData?.h_pembayaran ??
        responseData?.list_data ??
        responseData?.history_pembayaran ??
        responseData?.data ??
        responseData;

      const history = getHistoryPembayaran({
        h_pembayaran: Array.isArray(historyRaw)
          ? historyRaw
          : historyRaw && typeof historyRaw === "object"
            ? historyRaw
            : [],
      });

      setHistoryPembayaranByBilling((prev) => ({
        ...prev,
        [noBilling]: history,
      }));
    } catch (error) {
      console.error("ERROR GET HISTORY PEMBAYARAN:", error);
      setExpandedRows((prev) => ({
        ...prev,
        [id]: false,
      }));
      await swal.error(error?.message || "Gagal mengambil history pembayaran.");
    } finally {
      setLoadingHistoryPembayaran((prev) => ({
        ...prev,
        [noBilling]: false,
      }));
    }
  };

  // ===================================================
  // OPEN PAYMENT
  // ===================================================

  const openPayment = (
    data = null
  ) => {

    const selectedPaymentData = (
      data
        ? [data]
        : allData.filter((item) => selectedIds.includes(item.id))
    ).filter(
      (item) => canUseFakturPaymentAction(item) && isPayableInvoice(item)
    );

    // Faktur dengan saldo piutang 0 atau sudah lunas tidak dapat dibayar kembali.
    if (!selectedPaymentData.length) {
      swal.error("Tidak ada faktur dengan saldo piutang yang dapat dibayar.");
      return;
    }

    if (data) {
      setSelectedData(selectedPaymentData[0]);
    } else {
      setSelectedData(selectedPaymentData);
    }

    const initialPaymentNominals = {};
    selectedPaymentData.forEach((item, index) => {
      const key = String(
        item?.piutang_id ?? item?.id ?? item?.no_billing ?? item?.no_faktur ?? index
      );
      initialPaymentNominals[key] = Number(
        item?.saldo_piutang ?? item?.sisa_tagihan ?? item?.nominal_tagihan ?? 0
      ) || 0;
    });
    setPaymentNominalByInvoice(initialPaymentNominals);

    setPaymentMethod(
      "DIRECT_TRANSFER"
    );
    setNomorParkDokumenSAP("");
    setNamaBankPembayaran("");

    setPaymentAllocationMode("MANUAL");
    setPaymentAllocation({});

    setDueDateGiro(
      ""
    );

    setPlannedPaymentDate(
      ""
    );

    setPaymentFile(
      null
    );
    setPaymentKasirFile(null);

    setDescription(
      ""
    );

    setShowPaymentModal(
      true
    );

    setPaymentPartialAmount("");
    setPaymentAllocation({});
    setShowPaymentAllocation(false);
    setPaymentAllocationMode("MANUAL");

  };


  // ===================================================
  // CLOSE PAYMENT
  // ===================================================

  const closePayment = () => {

    setShowPaymentModal(
      false
    );

    setSelectedData(
      null
    );

    setPaymentPartialAmount("");
    setPaymentAllocation({});
    setShowPaymentAllocation(false);
    setPaymentAllocationMode("MANUAL");
    setPaymentKasirFile(null);

  };


  // ===================================================
  // PROCESS FULL PAYMENT
  // ===================================================

  const handlePayment = async () => {
    if (paymentSubmitLock.current) return;

    if (paymentMethod === "DIRECT_TRANSFER" && !String(namaBankPembayaran || "").trim()) {
      await swal.error("Nama bank wajib diisi untuk metode Direct Transfer.");
      return;
    }

    if (paymentMethod === "PEMBEBANAN_AFILIASI" && !String(nomorParkDokumenSAP || "").trim()) {
      await swal.error("Nomor Park Dokumen SAP wajib diisi untuk metode Pembebanan Afiliasi.");
      return;
    }

    if (!paymentFile) {
      swal.error("File bukti pembayaran wajib diupload.");
      return;
    }

    if (paymentMethod === "CASH" && !paymentKasirFile) {
      await swal.error("Bukti serah terima dari kasir wajib diupload untuk metode Cash.");
      return;
    }

    if (paymentMethod === "PARTIAL_PAYMENT") {
      if (!canUsePartialPayment) {
        swal.error(
          "Partial Payment hanya dapat digunakan untuk faktur dari 1 customer yang sama."
        );
        return;
      }

      const paymentAmount =
        parseNominal(paymentPartialAmount);

      if (paymentAmount <= 0) {
        swal.error(
          "Masukkan nominal pembayaran terlebih dahulu."
        );
        return;
      }

      if (!showPaymentAllocation) {
        swal.error(
          "Klik Tampilkan Alokasi Pembayaran terlebih dahulu."
        );
        return;
      }

      if (allocatedPaymentTotal <= 0) {
        swal.error(
          "Minimal 1 faktur harus memiliki alokasi pembayaran."
        );
        return;
      }

      if (allocatedPaymentTotal > paymentAmount) {
        swal.error(
          "Total alokasi tidak boleh melebihi nominal pembayaran."
        );
        return;
      }

      if (allocatedPaymentTotal > totalSelectedPayment) {
        swal.error(
          "Total alokasi tidak boleh melebihi total sisa tagihan."
        );
        return;
      }

      const selectedInvoices =
        selectedPaymentInvoices.filter(
          invoice =>
            Number(
              paymentAllocation?.[
              invoice?.no_faktur
              ] || 0
            ) > 0
        );

      if (selectedInvoices.length === 0) {
        swal.error(
          "Minimal 1 faktur harus memiliki alokasi pembayaran."
        );
        return;
      }

      paymentSubmitLock.current = true;
      setIsSubmittingPayment(true);

      try {
        const formData =
          new FormData();

        const payload = {
          jenis_pembayaran:
            "PARTIAL_PAYMENT",

          metode_pembayaran:
            paymentMethod,

          nomor_park_dokumen_sap:
            paymentMethod === "PEMBEBANAN_AFILIASI"
              ? String(nomorParkDokumenSAP || "").trim()
              : null,
          nama_bank:
            paymentMethod === "DIRECT_TRANSFER"
              ? String(namaBankPembayaran || "").trim()
              : null,

          nominal_bayar:
            paymentAmount,

          keterangan:
            description || "",

          user_id:
            loginAccess?.user_id || null,

          nip:
            loginAccess?.nip || null,

          faktur:
            selectedInvoices.map(
              invoice => ({
                piutang_id:
                  invoice?.piutang_id ||
                  invoice?.id ||
                  null,

                faktur_petugas_id:
                  invoice?.faktur_petugas_id ?? null,

                no_faktur:
                  invoice?.no_faktur ||
                  null,

                no_billing:
                  invoice?.no_billing ||
                  null,

                customer:
                  invoice?.customer_id ||
                  invoice?.customer ||
                  null,

                total_bayar:
                  Number(
                    invoice?.saldo_piutang ??
                    invoice?.sisa_tagihan ??
                    invoice?.nominal_tagihan ??
                    0
                  ),

                saldo_piutang:
                  Number(
                    invoice?.saldo_piutang ??
                    invoice?.sisa_tagihan ??
                    0
                  ),

                nominal_pembayaran:
                  Number(
                    paymentAllocation?.[
                    invoice?.no_faktur
                    ] || 0
                  ),
              })
            ),
        };

        formData.append(
          "payload",
          JSON.stringify(payload)
        );

        formData.append(
          "lampiran",
          paymentFile,
          paymentFile.name
        );

        if (paymentMethod === "CASH" && paymentKasirFile) {
          formData.append(
            "files_kasir",
            paymentKasirFile,
            paymentKasirFile.name
          );
        }

        const res =
          await storeSchema.actions.insertBayarFaktur(
            formData
          );

        if (res?.status !== true) {
          throw new Error(
            res?.message ||
            "Gagal menyimpan pembayaran."
          );
        }

        swal.success(
          res?.message ||
          "Pembayaran berhasil disimpan."
        );

        closePayment();

        setSelectedIds([]);

        await getDataBayarFaktur();

      } catch (error) {

        console.error(
          "ERROR INSERT BAYAR FAKTUR:",
          error
        );

        swal.error(
          error?.message ||
          "Gagal menyimpan pembayaran."
        );
      } finally {
        paymentSubmitLock.current = false;
        setIsSubmittingPayment(false);
      }

      return;
    }

    const dataToPay =
      Array.isArray(selectedData)
        ? selectedData
        : [selectedData];

    if (
      !dataToPay.length ||
      !dataToPay.some(Boolean)
    ) {
      swal.error(
        "Tidak ada faktur yang dipilih."
      );
      return;
    }

    paymentSubmitLock.current = true;
    setIsSubmittingPayment(true);

    try {

      const formData =
        new FormData();

      const payload = {
        jenis_pembayaran:
          "FULL_PAYMENT",

        metode_pembayaran:
          paymentMethod,

        nomor_park_dokumen_sap:
          paymentMethod === "PEMBEBANAN_AFILIASI"
            ? String(nomorParkDokumenSAP || "").trim()
            : null,
        nama_bank:
          paymentMethod === "DIRECT_TRANSFER"
            ? String(namaBankPembayaran || "").trim()
            : null,

        nominal_bayar:
          totalPayment,

        keterangan:
          description || "",

        user_id:
          loginAccess?.user_id || null,

        nip:
          loginAccess?.nip || null,

        faktur:
          dataToPay
            .filter(Boolean)
            .map(
              (item, index) => ({
                piutang_id:
                  item?.piutang_id ||
                  item?.id ||
                  null,

                faktur_petugas_id:
                  item?.faktur_petugas_id ?? null,

                no_faktur:
                  item?.no_faktur ||
                  null,

                no_billing:
                  item?.no_billing ||
                  null,

                customer:
                  item?.customer_id ||
                  item?.customer ||
                  null,

                nominal_pembayaran:
                  Number(
                    paymentNominalByInvoice[getPaymentItemKey(item, index)] ??
                    item?.saldo_piutang ??
                    item?.sisa_tagihan ??
                    item?.nominal_tagihan ??
                    0
                  ),

                total_bayar:
                  Number(
                    paymentNominalByInvoice[getPaymentItemKey(item, index)] ??
                    item?.saldo_piutang ??
                    item?.sisa_tagihan ??
                    item?.nominal_tagihan ??
                    0
                  ),

                saldo_piutang:
                  Number(
                    item?.saldo_piutang ??
                    item?.sisa_tagihan ??
                    0
                  ),
              })
            ),
      };

      formData.append(
        "payload",
        JSON.stringify(payload)
      );

      formData.append(
        "lampiran",
        paymentFile,
        paymentFile.name
      );

      if (paymentMethod === "CASH" && paymentKasirFile) {
        formData.append(
          "files_kasir",
          paymentKasirFile,
          paymentKasirFile.name
        );
      }

      const res =
        await storeSchema.actions.insertBayarFaktur(
          formData
        );

      if (res?.status !== true) {
        throw new Error(
          res?.message ||
          "Gagal menyimpan pembayaran."
        );
      }

      swal.success(
        res?.message ||
        "Pembayaran berhasil disimpan."
      );

      closePayment();

      setSelectedIds([]);

      await getDataBayarFaktur();

    } catch (error) {

      console.error(
        "ERROR INSERT BAYAR FAKTUR:",
        error
      );

      swal.error(
        error?.message ||
        "Gagal menyimpan pembayaran."
      );
    } finally {
      paymentSubmitLock.current = false;
      setIsSubmittingPayment(false);
    }
  };

  // ===================================================
  // PENERIMAAN LAIN
  // Menggunakan endpoint insertBayarFaktur yang sama.
  // Tidak mengirim customer/no billing/faktur karena penerimaan ini tidak
  // dialokasikan ke faktur tertentu dari modal ini.
  // ===================================================

  const openPenerimaanLain = () => {
    setPenerimaanNominal("");
    setPenerimaanDocumentNumber("");
    setPenerimaanTanggal(new Date().toISOString().slice(0, 10));
    setPenerimaanMetode("DIRECT_TRANSFER");
    setPenerimaanBukti(null);
    setPenerimaanKeterangan("");
    setShowPenerimaanLainModal(true);
  };

  const closePenerimaanLain = () => {
    if (isSubmittingPenerimaan) return;
    setShowPenerimaanLainModal(false);
    setPenerimaanNominal("");
    setPenerimaanDocumentNumber("");
    setPenerimaanMetode("DIRECT_TRANSFER");
    setPenerimaanNamaBank("");
    setPenerimaanBukti(null);
    setPenerimaanKeterangan("");
  };

  const handleSubmitPenerimaanLain = async () => {
    const documentNumber = String(penerimaanDocumentNumber ?? "").trim();
    if (!documentNumber) {
      await swal.error("Document Number wajib diisi.");
      return;
    }

    const nominal = parseNominal(penerimaanNominal);
    if (nominal <= 0) {
      await swal.error("Masukkan nominal penerimaan yang valid.");
      return;
    }
    if (!penerimaanTanggal) {
      await swal.error("Tanggal pembayaran wajib diisi.");
      return;
    }
    if (!penerimaanMetode) {
      await swal.error("Pilih metode pembayaran.");
      return;
    }
    if (
      penerimaanMetode === "DIRECT_TRANSFER" &&
      !String(penerimaanNamaBank || "").trim()
    ) {
      await swal.error("Nama bank wajib diisi untuk metode Direct Transfer.");
      return;
    }
    if (!penerimaanBukti) {
      await swal.error("Bukti penerimaan wajib diupload.");
      return;
    }

    try {
      setIsSubmittingPenerimaan(true);
      const formData = new FormData();
      const payload = {
        jenis_pembayaran: "PENERIMAAN_LAIN",
        document_number: documentNumber,
        metode_pembayaran: penerimaanMetode,
        nama_bank: penerimaanMetode === "DIRECT_TRANSFER"
          ? String(penerimaanNamaBank || "").trim()
          : null,
        nominal_bayar: nominal,
        tanggal_pembayaran: penerimaanTanggal,
        keterangan: penerimaanKeterangan || "Penerimaan lain",
        user_id: loginAccess?.user_id || null,
        nip: loginAccess?.nip || null,
      };
      formData.append("payload", JSON.stringify(payload));
      formData.append("lampiran", penerimaanBukti, penerimaanBukti.name);

      const res = await storeSchema.actions.insertPenerimaanLain(formData);
      if (res?.status !== true) {
        throw new Error(res?.message || "Gagal menyimpan penerimaan lain.");
      }

      swal.success(res?.message || "Penerimaan lain berhasil disimpan.");
      setShowPenerimaanLainModal(false);
      setPenerimaanNominal("");
      setPenerimaanDocumentNumber("");
      setPenerimaanMetode("DIRECT_TRANSFER");
      setPenerimaanNamaBank("");
      setPenerimaanBukti(null);
      setPenerimaanKeterangan("");
      await getDataBayarFaktur();
    } catch (error) {
      console.error("ERROR INSERT PENERIMAAN LAIN:", error);
      swal.error(error?.message || "Gagal menyimpan penerimaan lain.");
    } finally {
      setIsSubmittingPenerimaan(false);
    }
  };


  // ===================================================
  // BIAYA LAIN
  // ===================================================

  const openBiayaLain = () => {
    setBiayaNomorDokumenSAP("");
    setBiayaNominal("");
    setBiayaCabang(null);
    setBiayaCustomer(null);
    setBiayaBilling(null);
    setBiayaCustomerOptions([]);
    setBiayaBillingOptions([]);
    setShowBiayaLainModal(true);
  };

  const closeBiayaLain = () => {
    if (isSubmittingBiayaLain) return;
    setShowBiayaLainModal(false);
    setBiayaNomorDokumenSAP("");
    setBiayaNominal("");
    setBiayaCabang(null);
    setBiayaCustomer(null);
    setBiayaBilling(null);
    setBiayaCustomerOptions([]);
    setBiayaBillingOptions([]);
  };

  // Customer hanya dimuat setelah cabang dipilih.
  const loadCustomerBiayaLain = async (cabangId) => {
    setBiayaCabang(cabangId || null);
    setBiayaCustomer(null);
    setBiayaBilling(null);
    setBiayaCustomerOptions([]);
    setBiayaBillingOptions([]);

    if (cabangId === null || cabangId === undefined || String(cabangId).trim() === "") {
      return;
    }

    try {
      setLoadingBiayaCustomer(true);
      const res = await storeSchema.actions.getDataPelanggan({
        page: 1,
        limit: 9999,
        cabang_id: [cabangId],
      });

      if (res?.status !== true) {
        throw new Error(res?.message || "Gagal mengambil data customer.");
      }

      const responseData = res?.data;
      const rows = Array.isArray(responseData)
        ? responseData
        : responseData?.list_data || responseData?.data || responseData?.rows || [];

      const unique = new Map();
      rows.forEach((item) => {
        const customerId = item?.kode_customer ?? item?.customer ?? item?.customer_id;
        if (customerId === null || customerId === undefined || String(customerId).trim() === "") return;

        const key = String(customerId);
        if (unique.has(key)) return;

        const name = item?.name ?? item?.nama_customer ?? item?.nama ?? "";
        unique.set(key, {
          value: customerId,
          customer_id: customerId,
          nama_customer: name || key,
          label: `${customerId}${name ? ` - ${name}` : ""}`,
        });
      });

      setBiayaCustomerOptions(Array.from(unique.values()));
    } catch (error) {
      console.error("ERROR GET CUSTOMER BIAYA LAIN:", error);
      setBiayaCustomerOptions([]);
      await swal.error(error?.message || "Gagal mengambil data customer.");
    } finally {
      setLoadingBiayaCustomer(false);
    }
  };

  // Billing dimuat dari API berdasarkan cabang dan customer yang dipilih.
  // Pola request sama dengan Alokasi Penerimaan Lain, dengan limit 9999.
  const loadBillingBiayaLain = async (customerOption) => {
    setBiayaCustomer(customerOption || null);
    setBiayaBilling(null);
    setBiayaBillingOptions([]);

    if (!customerOption?.value || !biayaCabang) return;

    try {
      setLoadingBiayaBilling(true);
      const res = await storeSchema.actions.getDataBayarFaktur({
        page: 1,
        limit: 9999,
        keyword: "",
        sales_office: [biayaCabang],
        customer: [customerOption.value],
        status: "ALL",
        status_verifikasi: "ALL",
        start_date: "",
        end_date: "",
      });

      if (res?.status !== true) {
        throw new Error(res?.message || "Gagal mengambil data billing customer.");
      }

      const responseData = res?.data;
      const rows = Array.isArray(responseData)
        ? responseData
        : Array.isArray(responseData?.list_data)
          ? responseData.list_data
          : [];

      const uniqueBilling = new Map();
      rows.forEach((rawItem, index) => {
        const item = normalizeBayarFakturRow(rawItem, index, 1, 9999);
        const noBilling = String(item?.no_billing ?? "").trim();
        if (!noBilling || noBilling === "-") return;

        const customerId = item?.customer_id ?? item?.customer;
        if (String(customerId) !== String(customerOption.value)) return;

        const saldo = Number(item?.saldo_piutang ?? item?.sisa_tagihan ?? 0);
        if (saldo <= 0) return;

        if (!uniqueBilling.has(noBilling)) {
          uniqueBilling.set(noBilling, {
            value: noBilling,
            label: `${noBilling} - ${formatRupiah(saldo)}`,
            no_billing: noBilling,
            customer_id: customerId,
            nama_customer: item?.nama_customer || customerOption.nama_customer,
            piutang_id: item?.piutang_id ?? item?.id ?? null,
            no_faktur: item?.no_faktur ?? null,
            saldo_piutang: saldo,
            nominal_tagihan: Number(item?.nominal_tagihan ?? item?.total_invoice ?? item?.dpp ?? 0),
            raw: rawItem,
            row_index: index,
          });
        }
      });

      setBiayaBillingOptions(Array.from(uniqueBilling.values()));
    } catch (error) {
      console.error("ERROR GET BILLING BIAYA LAIN:", error);
      setBiayaBillingOptions([]);
      await swal.error(error?.message || "Gagal mengambil data billing.");
    } finally {
      setLoadingBiayaBilling(false);
    }
  };

  const handleSubmitBiayaLain = async () => {
    const nomorDokumenSAP = String(biayaNomorDokumenSAP || "").trim();
    const nominal = parseNominal(biayaNominal);

    if (!nomorDokumenSAP) {
      await swal.error("Nomor Dokumen SAP wajib diisi.");
      return;
    }
    if (nominal <= 0) {
      await swal.error("Nominal Biaya harus lebih dari 0.");
      return;
    }
    if (!biayaCabang) {
      await swal.error("Pilih cabang terlebih dahulu.");
      return;
    }
    if (!biayaCustomer?.value) {
      await swal.error("Pilih customer terlebih dahulu.");
      return;
    }
    if (!biayaBilling?.value) {
      await swal.error("Pilih billing terlebih dahulu.");
      return;
    }

    try {
      setIsSubmittingBiayaLain(true);
      const formData = new FormData();
      const billingData = biayaBilling.raw || {};

      const payload = {
        jenis_pembayaran: "BIAYA_LAIN",
        metode_pembayaran: null,
        nomor_park_dokumen_sap: nomorDokumenSAP,
        nama_bank: null,
        nominal_bayar: nominal,
        keterangan: "Biaya Lain",
        user_id: loginAccess?.user_id || null,
        nip: loginAccess?.nip || null,
        faktur: [
          {
            piutang_id: biayaBilling.piutang_id || billingData?.piutang_id || billingData?.id || null,
            faktur_petugas_id: billingData?.faktur_petugas_id ?? null,
            no_faktur: biayaBilling.no_faktur || billingData?.no_faktur || null,
            no_billing: biayaBilling.no_billing,
            customer: biayaCustomer.value,
            nominal_tagihan: Number(biayaBilling.nominal_tagihan || 0),
            saldo_piutang: Number(biayaBilling.saldo_piutang || 0),
            nominal_pembayaran: nominal,
          },
        ],
      };

      // Tidak ada lampiran untuk transaksi Biaya Lain.
      formData.append("payload", JSON.stringify(payload));

      const res = await storeSchema.actions.insertBayarFaktur(formData);
      if (res?.status !== true) {
        throw new Error(res?.message || "Gagal menyimpan Biaya Lain.");
      }

      await swal.success(res?.message || "Biaya Lain berhasil disimpan.");
      setShowBiayaLainModal(false);
      setBiayaNomorDokumenSAP("");
      setBiayaNominal("");
      setBiayaCabang(null);
      setBiayaCustomer(null);
      setBiayaBilling(null);
      setBiayaCustomerOptions([]);
      setBiayaBillingOptions([]);
      await getDataBayarFaktur();
    } catch (error) {
      console.error("ERROR INSERT BIAYA LAIN:", error);
      await swal.error(error?.message || "Gagal menyimpan Biaya Lain.");
    } finally {
      setIsSubmittingBiayaLain(false);
    }
  };


  // ===================================================
  // OPEN PARTIAL PAYMENT
  // =====================================================

  const openPartialPayment = async (
    data = null
  ) => {
    if (data && !canUseFakturPaymentAction(data)) return;

    const customerId = data?.customer_id ? data.customer_id : "";
    setPartialPaymentAmount("");
    setPartialPaymentFile(null);
    setPartialPaymentMethod("MANUAL");
    setPartialPaymentPaymentMethod("DIRECT_TRANSFER");
    setPartialNomorParkDokumenSAP("");
    setPartialNamaBankPembayaran("");
    setPartialSelectedIds([]);
    setPartialAllocation([]);
    setSelectedCustomerId(customerId);
    setPartialInvoiceData([]);
    setShowPartialPaymentModal(true);
    if (customerId) {
      await loadPartialInvoices(customerId);
    }
  };

  const loadPartialInvoices = (customerId) => {
    if (!customerId) {
      setPartialInvoiceData([]);
      return;
    }

    const rows = allData.filter((item) =>
      String(item?.customer_id ?? item?.customer ?? "") === String(customerId)
    );

    setPartialInvoiceData(rows);
  };


  // ===================================================
  // CLOSE PARTIAL PAYMENT
  // =====================================================

  const closePartialPayment = () => {

    if (isSubmittingPartialPayment) return;

    setShowPartialPaymentModal(
      false
    );

    setPartialPaymentAmount("");
    setPartialPaymentFile(null);

    setPartialPaymentMethod(
      "MANUAL"
    );
    setPartialPaymentPaymentMethod("DIRECT_TRANSFER");
    setPartialNomorParkDokumenSAP("");
    setPartialNamaBankPembayaran("");

    setPartialSelectedIds([]);

    setPartialAllocation([]);

    setSelectedCustomerId("");
    setPartialInvoiceData([]);

  };


  // ===================================================
  // SELECT PARTIAL INVOICE
  // =====================================================

  const handlePartialSelectOne = (
    id
  ) => {

    setPartialSelectedIds(
      prev => {

        if (
          prev.includes(id)
        ) {

          return prev.filter(
            x =>
              x !== id
          );

        }

        return [
          ...prev,
          id,
        ];

      }
    );

  };


  // ===================================================
  // GET UNPAID INVOICES
  // ===================================================

  const getPayableInvoices = () => {

    if (
      !selectedCustomerId
    ) {

      return [];

    }

    return partialInvoiceData.filter(
      item =>

        String(
          item.customer_id
        ) ===
        String(
          selectedCustomerId
        )

        &&

        Number(
          item.saldo_piutang ??
          (Number(item?.dpp || 0) - Number(item?.collections || item?.total_dibayar || 0))
        ) > 0
    );

  };


  // ===================================================
  // SYSTEM ALLOCATION
  // ===================================================

  const generateSystemAllocation = () => {

    const paymentAmount =
      parseNominal(
        partialPaymentAmount
      );


    if (
      paymentAmount <= 0
    ) {

      setPartialAllocation([]);

      return;

    }


    let remaining =
      paymentAmount;


    /*
     * Sistem mengambil faktur yang masih memiliki saldo.
     * Prioritas saldo terbesar -> terkecil.
     * Dengan demikian billing 60 juta dipenuhi lebih dahulu,
     * lalu sisa pembayaran masuk ke billing 50 juta.
     */
    const payableInvoices =
      getPayableInvoices()
        .sort((a, b) =>
          Number(b.saldo_piutang ?? b.sisa_tagihan ?? 0) -
          Number(a.saldo_piutang ?? a.sisa_tagihan ?? 0)
        );


    const allocation = [];


    for (
      const invoice
      of payableInvoices
    ) {

      if (
        remaining <= 0
      ) {

        break;

      }


      const invoiceRemaining =
        Number(
          invoice.saldo_piutang ??
          Math.max(0, Number(invoice?.dpp || 0) - Number(invoice?.collections || invoice?.total_dibayar || 0)) ??
          0
        );


      if (
        invoiceRemaining <= 0
      ) {

        continue;

      }


      const payment =
        Math.min(
          remaining,
          invoiceRemaining
        );


      allocation.push({

        ...invoice,

        nominal_pembayaran:
          payment,

        sisa_tagihan_setelah_bayar:
          invoiceRemaining -
          payment,

        status_pembayaran:
          payment >=
            invoiceRemaining
            ? "LUNAS"
            : "PARTIAL",

      });


      remaining -= payment;

    }


    setPartialAllocation(
      allocation
    );

  };


  // ===================================================
  // MANUAL ALLOCATION
  // ===================================================

  const generateManualAllocation = () => {

    const paymentAmount =
      parseNominal(
        partialPaymentAmount
      );


    if (
      paymentAmount <= 0
    ) {

      setPartialAllocation([]);

      return;

    }


    // Ambil hanya faktur yang dipilih dan masih memiliki saldo.
    // Alokasi mengikuti saldo terbesar ke terkecil agar sisa dana
    // otomatis diteruskan ke billing terpilih berikutnya.
    const selectedInvoices =
      partialInvoiceData
        .filter((item) =>
          partialSelectedIds.some((id) => String(id) === String(item.id)) &&
          (item.status === "BELUM_DIBAYAR" || item.status === "PARTIAL") &&
          Number(
            item.saldo_piutang ??
            (Number(item?.dpp || 0) - Number(item?.collections || item?.total_dibayar || 0))
          ) > 0
        )
        .sort((a, b) => {
          const saldoA = Number(
            a.saldo_piutang ??
            (Number(a?.dpp || 0) - Number(a?.collections || a?.total_dibayar || 0))
          );
          const saldoB = Number(
            b.saldo_piutang ??
            (Number(b?.dpp || 0) - Number(b?.collections || b?.total_dibayar || 0))
          );
          return saldoB - saldoA;
        });

    if (selectedInvoices.length === 0) {
      setPartialAllocation([]);
      swal.error("Faktur yang dipilih tidak memiliki sisa tagihan yang bisa dibayar.");
      return;
    }

    let remaining = paymentAmount;


    const allocation = [];


    for (
      const invoice
      of selectedInvoices
    ) {

      if (
        remaining <= 0
      ) {

        break;

      }


      const invoiceRemaining =
        Number(
          invoice.saldo_piutang ??
          Math.max(0, Number(invoice?.dpp || 0) - Number(invoice?.collections || invoice?.total_dibayar || 0)) ??
          0
        );


      if (
        invoiceRemaining <= 0
      ) {

        continue;

      }


      const payment =
        Math.min(
          remaining,
          invoiceRemaining
        );


      allocation.push({

        ...invoice,

        nominal_pembayaran:
          payment,

        sisa_tagihan_setelah_bayar:
          invoiceRemaining -
          payment,

        status_pembayaran:
          payment >=
            invoiceRemaining
            ? "LUNAS"
            : "PARTIAL",

      });


      remaining -= payment;

    }


    setPartialAllocation(
      allocation
    );

  };


  // ===================================================
  // GENERATE PARTIAL ALLOCATION
  // ===================================================

  const generatePartialAllocation = () => {

    if (
      !selectedCustomerId
    ) {

      swal.error(
        "Pilih customer terlebih dahulu."
      );

      return;

    }

    const paymentAmount =
      parseNominal(
        partialPaymentAmount
      );


    if (
      paymentAmount <= 0
    ) {

      swal.error(
        "Masukkan nominal pembayaran terlebih dahulu."
      );

      return;

    }


    if (
      partialPaymentMethod === "MANUAL" &&
      partialSelectedIds.length === 0
    ) {
      swal.error("Pilih minimal 1 faktur.");
      return;
    }

    const invoicesForAllocation =
      partialPaymentMethod === "MANUAL"
        ? getPayableInvoices().filter((item) =>
          partialSelectedIds.some((id) => String(id) === String(item.id))
        )
        : getPayableInvoices();

    const availableBalance = invoicesForAllocation.reduce(
      (sum, invoice) => sum + Number(invoice.saldo_piutang ?? invoice.sisa_tagihan ?? 0),
      0
    );

    if (paymentAmount > availableBalance) {
      swal.error(
        `Nominal pembayaran (${formatRupiah(paymentAmount)}) melebihi total saldo billing yang dipilih (${formatRupiah(availableBalance)}). Pilih billing tambahan atau kurangi nominal pembayaran.`
      );
      return;
    }

    if (partialPaymentMethod === "MANUAL") {
      generateManualAllocation();
    } else {
      generateSystemAllocation();
    }

  };


  // ===================================================
  // HANDLE PARTIAL PAYMENT
  // ===================================================

  const handlePartialPayment = async () => {
    if (!selectedCustomerId) {
      await swal.error("Pilih customer terlebih dahulu.");
      return;
    }

    const paymentAmount = parseNominal(partialPaymentAmount);
    if (paymentAmount <= 0) {
      await swal.error("Masukkan nominal pembayaran yang valid.");
      return;
    }

    if (!Array.isArray(partialAllocation) || partialAllocation.length === 0) {
      await swal.error("Generate alokasi pembayaran terlebih dahulu.");
      return;
    }

    if (!partialPaymentFile) {
      await swal.error("Bukti pembayaran wajib diupload.");
      return;
    }

    if (!partialPaymentPaymentMethod) {
      await swal.error("Pilih metode pembayaran terlebih dahulu.");
      return;
    }

    if (
      partialPaymentPaymentMethod === "DIRECT_TRANSFER" &&
      !String(partialNamaBankPembayaran || "").trim()
    ) {
      await swal.error("Nama bank wajib diisi untuk metode Direct Transfer.");
      return;
    }

    if (
      partialPaymentPaymentMethod === "PEMBEBANAN_AFILIASI" &&
      !String(partialNomorParkDokumenSAP || "").trim()
    ) {
      await swal.error("Nomor Park Dokumen SAP wajib diisi untuk metode Pembebanan Afiliasi.");
      return;
    }

    const selectedInvoices = partialAllocation.filter(
      (item) => Number(item?.nominal_pembayaran || 0) > 0
    );

    const allocatedPaymentTotal = selectedInvoices.reduce(
      (sum, item) => sum + Number(item?.nominal_pembayaran || 0),
      0
    );

    if (allocatedPaymentTotal <= 0) {
      await swal.error("Minimal 1 faktur harus memiliki alokasi pembayaran.");
      return;
    }

    if (allocatedPaymentTotal !== paymentAmount) {
      await swal.error(
        `Seluruh dana harus dialokasikan ke billing yang dipilih. Nominal pembayaran ${formatRupiah(paymentAmount)}, sedangkan total alokasi ${formatRupiah(allocatedPaymentTotal)}.`
      );
      return;
    }

    try {
      setIsSubmittingPartialPayment(true);
      const formData = new FormData();

      // Samakan struktur payload dengan proses Partial Payment di modal Bayar Sekarang.
      const payload = {
        jenis_pembayaran: "PARTIAL_PAYMENT",
        metode_pembayaran: partialPaymentPaymentMethod,
        nomor_park_dokumen_sap:
          partialPaymentPaymentMethod === "PEMBEBANAN_AFILIASI"
            ? String(partialNomorParkDokumenSAP || "").trim()
            : null,
        nama_bank:
          partialPaymentPaymentMethod === "DIRECT_TRANSFER"
            ? String(partialNamaBankPembayaran || "").trim()
            : null,
        nominal_bayar: paymentAmount,
        keterangan: `Partial Payment - ${partialPaymentMethod === "MANUAL" ? "Alokasi Manual" : "Alokasi Sistem"}`,
        user_id: loginAccess?.user_id || null,
        nip: loginAccess?.nip || null,
        faktur: selectedInvoices.map((invoice) => ({
          piutang_id: invoice?.piutang_id || invoice?.id || null,
          faktur_petugas_id: invoice?.faktur_petugas_id ?? null,
          no_faktur: invoice?.no_faktur || null,
          no_billing: invoice?.no_billing || null,
          customer: invoice?.customer_id || invoice?.customer || selectedCustomerId,
          nominal_tagihan: Number(
            invoice?.nominal_tagihan ?? invoice?.total_invoice ?? invoice?.dpp ?? 0
          ),
          saldo_piutang: Number(invoice?.saldo_piutang ?? invoice?.sisa_tagihan ?? 0),
          nominal_pembayaran: Number(invoice?.nominal_pembayaran || 0),
        })),
      };

      formData.append("payload", JSON.stringify(payload));
      formData.append("lampiran", partialPaymentFile, partialPaymentFile.name);

      const res = await storeSchema.actions.insertBayarFaktur(formData);
      if (res?.status !== true) {
        throw new Error(res?.message || "Gagal menyimpan Partial Payment.");
      }

      await swal.success(res?.message || "Partial Payment berhasil disimpan.");
      setSelectedIds((prev) => prev.filter(
        (id) => !selectedInvoices.some((item) => String(item?.id) === String(id))
      ));
      closePartialPayment();
      await getDataBayarFaktur();
    } catch (error) {
      console.error("ERROR INSERT PARTIAL PAYMENT:", error);
      await swal.error(error?.message || "Gagal menyimpan Partial Payment.");
    } finally {
      setIsSubmittingPartialPayment(false);
    }
  };

  // ===================================================
  // RENDER STATUS
  // ===================================================


  // ============================================================
  // PARTIAL PAYMENT DI MODAL BAYAR SEKARANG
  // Hanya tersedia jika minimal 2 faktur dipilih dan semua faktur
  // tersebut dimiliki oleh 1 customer yang sama.
  // ============================================================

  const paymentSelection = useMemo(() => {
    if (Array.isArray(selectedData)) return selectedData;
    return selectedData ? [selectedData] : [];
  }, [selectedData]);

  const selectedPaymentCustomer = useMemo(() => {
    const customers = [
      ...new Set(
        paymentSelection
          .map((item) => item?.customer_id)
          .filter(Boolean)
      ),
    ];

    return customers.length === 1 ? customers[0] : null;
  }, [paymentSelection]);

  const selectedPaymentCustomerName = useMemo(() => {
    const item = paymentSelection.find(
      (v) =>
        String(v?.customer_id) ===
        String(selectedPaymentCustomer)
    );

    return item?.nama_customer || "-";
  }, [paymentSelection, selectedPaymentCustomer]);

  // Partial Payment dapat digunakan untuk 1 faktur maupun
  // beberapa faktur, selama faktur yang dipilih berasal
  // dari customer yang sama.
  const canUsePartialPayment =
    paymentSelection.length > 0 &&
    !!selectedPaymentCustomer;

  const selectedPaymentInvoices = useMemo(() => {
    return paymentSelection.filter(
      (item) =>
        String(item?.customer_id) ===
        String(selectedPaymentCustomer) &&
        Number(
          item?.saldo_piutang ??
          Math.max(0, Number(item?.dpp || 0) - Number(item?.collections || item?.total_dibayar || 0)) ??
          0
        ) > 0
    );
  }, [paymentSelection, selectedPaymentCustomer]);

  const totalSelectedPayment = useMemo(() => {
    return selectedPaymentInvoices.reduce(
      (sum, item) =>
        sum +
        Number(
          item?.saldo_piutang ??
          Math.max(0, Number(item?.dpp || 0) - Number(item?.collections || item?.total_dibayar || 0)) ??
          0
        ),
      0
    );
  }, [selectedPaymentInvoices]);

  const allocatedPaymentTotal = useMemo(() => {
    return Object.values(paymentAllocation || {}).reduce(
      (sum, value) =>
        sum + Number(value || 0),
      0
    );
  }, [paymentAllocation]);

  const resetPaymentMethodState = () => {
    setPaymentMethod("DIRECT_TRANSFER");
    setNomorParkDokumenSAP("");
    setDueDateGiro("");
    setPlannedPaymentDate("");
    setPaymentAllocationMode("MANUAL");
    setPaymentAllocation({});
    setPaymentPartialAmount("");
    setShowPaymentAllocation(false);
  };

  const handleSelectPaymentMethod = (method) => {
    if (
      method === "PARTIAL_PAYMENT" &&
      !canUsePartialPayment
    ) {
      return;
    }

    setPaymentMethod(method);

    if (method !== "PARTIAL_PAYMENT") {
      setPaymentAllocationMode("MANUAL");
      setPaymentAllocation({});
      setPaymentPartialAmount("");
      setShowPaymentAllocation(false);
    }
  };

  const handleAutoAllocatePayment = () => {
    const paymentAmount = Math.min(
      parseNominal(paymentPartialAmount),
      totalSelectedPayment
    );

    let remaining = paymentAmount;
    const allocation = {};

    selectedPaymentInvoices.forEach((invoice) => {
      const noFaktur = invoice?.no_faktur;
      const sisa = Number(
        invoice?.sisa_tagihan ??
        invoice?.nominal_tagihan ??
        0
      );

      const allocated =
        remaining > 0
          ? Math.min(remaining, sisa)
          : 0;

      allocation[noFaktur] = allocated;
      remaining -= allocated;
    });

    setPaymentAllocation(allocation);
  };

  const handleShowPaymentAllocation = () => {
    const paymentAmount =
      parseNominal(paymentPartialAmount);

    if (paymentAmount <= 0) {
      swal.error(
        "Masukkan nominal pembayaran terlebih dahulu."
      );
      return;
    }

    setShowPaymentAllocation(true);

    if (paymentAllocationMode === "SYSTEM") {
      handleAutoAllocatePayment();
    }
  };

  const handleManualAllocationChange = (
    noFaktur,
    value
  ) => {
    const invoice =
      selectedPaymentInvoices.find(
        (item) =>
          item?.no_faktur === noFaktur
      );

    const maxValue = Number(
      invoice?.sisa_tagihan ??
      invoice?.nominal_tagihan ??
      0
    );

    setPaymentAllocation((prev) => ({
      ...prev,
      [noFaktur]: Math.min(
        Math.max(0, Number(value || 0)),
        maxValue
      ),
    }));
  };

  useEffect(() => {
    if (
      paymentMethod === "PARTIAL_PAYMENT" &&
      !canUsePartialPayment
    ) {
      setPaymentMethod("DIRECT_TRANSFER");
      setPaymentAllocation({});
      setPaymentPartialAmount("");
      setShowPaymentAllocation(false);
      setPaymentAllocationMode("MANUAL");
    }
  }, [
    paymentMethod,
    canUsePartialPayment,
  ]);

  const renderStatus = (
    item
  ) => {

    const config =
      statusConfig[
      item?.status
      ];

    if (!config) {
      return "-";
    }

    const Icon = config.icon;
    const isLunas = item?.status_lunas === "SUDAH_LUNAS";

    return (
      <div className="flex flex-col items-start gap-1.5">
        <span className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap ${config.className}`}>
          <Icon />
          {config.label}
        </span>

        {item?.status === "SUDAH_DIBAYAR" && (
          <span className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap ${isLunas ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"}`}>
            <FaCheckCircle />
            {isLunas ? "Sudah Lunas" : "Belum Lunas"}
          </span>
        )}
      </div>
    );
  };


  // ===================================================
  // FAKTUR KEMBALI + VERIFIKASI
  // ===================================================

  const openFakturKembali = async (faktur = null) => {
    const selectedList = (
      faktur
        ? [faktur]
        : allData.filter((item) => selectedIds.includes(item.id))
    ).filter(canUseFakturPaymentAction);
    // Faktur Kembali tidak dapat diproses jika masih ada verifikasi pembayaran yang menunggu.
    const list = selectedList.filter((item) => !hasPendingVerifikasiPembayaran(item));
    const invalidList = selectedList.filter((item) => hasPendingVerifikasiPembayaran(item));

    if (!selectedList.length) {
      await swal.error("Silakan pilih minimal satu faktur terlebih dahulu.");
      return;
    }

    if (invalidList.length > 0) {
      const pesan = list.length
        ? `Sebanyak ${invalidList.length} faktur tidak dapat diproses sebagai Faktur Kembali karena masih memiliki verifikasi pembayaran berstatus Menunggu Verifikasi. Faktur tersebut otomatis dibatalkan dari pilihan.`
        : "Faktur Kembali tidak dapat dilakukan jika masih ada verifikasi pembayaran berstatus Menunggu Verifikasi. Faktur yang tidak memenuhi syarat otomatis dibatalkan dari pilihan.";

      await swal.custom('Attention !', pesan, 'warning');
      const invalidIds = invalidList.map((item) => item.id);
      setSelectedIds((prev) => prev.filter((id) => !invalidIds.includes(id)));
      if (!list.length) return;
    }

    setFakturKembaliList(list);
    setAlasanFakturKembali("");
    setAksiVerifikasiFaktur(null);
    setModeVerifikasiFaktur(false);
    setShowFakturKembaliModal(true);
  };

  const openVerifikasiFaktur = (faktur = null) => {
    const list = faktur ? [faktur] : selectedVerifikasiFakturList;
    const listMenunggu = list
    // const listMenunggu = list.filter(
    //   (item) => getStatusVerifikasiTukar(item) === "MENUNGGU_VERIFIKASI"
    // );

    if (!list.length || listMenunggu.length !== list.length) {
      swal.error("Pilih minimal satu faktur dengan status Menunggu Verifikasi.");
      return;
    }

    setFakturKembaliList(listMenunggu);
    setAlasanFakturKembali("");
    setAksiVerifikasiFaktur(null);
    setModeVerifikasiFaktur(true);
    setShowFakturKembaliModal(true);
  };

  const closeFakturKembali = () => {
    if (loadingFakturKembali) return;
    setShowFakturKembaliModal(false);
    setFakturKembaliList([]);
    setAlasanFakturKembali("");
    setAksiVerifikasiFaktur(null);
    setModeVerifikasiFaktur(false);
  };

  const handleInsertFakturKembali = async () => {
    if (!fakturKembaliList.length) {
      await swal.error("Silakan pilih minimal satu faktur terlebih dahulu.");
      return;
    }

    if (modeVerifikasiFaktur && !aksiVerifikasiFaktur) {
      await swal.error("Silakan pilih Terima atau Tolak terlebih dahulu.");
      return;
    }

    if ((!modeVerifikasiFaktur || aksiVerifikasiFaktur === "C") && alasanFakturKembali.trim().length < 10) {
      await swal.error(
        modeVerifikasiFaktur
          ? "Alasan penolakan faktur minimal 10 karakter."
          : "Alasan Faktur Kembali minimal 10 karakter."
      );
      return;
    }

    try {
      setLoadingFakturKembali(true);
      const payload = {
        faktur_petugas_id: fakturKembaliList.map((item) => item?.faktur_petugas_id || item?.id).filter(Boolean),
        alasan: modeVerifikasiFaktur && aksiVerifikasiFaktur === "A" ? "" : alasanFakturKembali.trim(),
        kd_status: aksiVerifikasiFaktur || "K",
        kegiatan: 'PENAGIHAN',
        user_id: loginAccess?.user_id || null,
        nip: loginAccess?.nip || null,
      };

      const res = modeVerifikasiFaktur ? await storeSchema.actions.insertFakturKembali(payload) : await storeSchema.actions.insertFakturKembaliNew(payload);
      if (res?.status !== true) {
        throw new Error(res?.message || "Gagal menyimpan Faktur Kembali.");
      }

      await swal.success(
        res?.message || (
          modeVerifikasiFaktur
            ? aksiVerifikasiFaktur === "A" ? "Faktur berhasil diterima." : "Faktur berhasil ditolak."
            : "Faktur Kembali berhasil disimpan."
        )
      );
      setShowFakturKembaliModal(false);
      setFakturKembaliList([]);
      setAlasanFakturKembali("");
      setAksiVerifikasiFaktur(null);
      setModeVerifikasiFaktur(false);
      setSelectedIds([]);
      await getDataBayarFaktur();
    } catch (error) {
      console.error("ERROR INSERT FAKTUR KEMBALI:", error);
      await swal.error(error?.message || "Gagal menyimpan Faktur Kembali.");
    } finally {
      setLoadingFakturKembali(false);
    }
  };

  // HISTORY PENUGASAN
  // ===================================================

  const openHistoryPenugasan = async (faktur) => {
    setSelectedHistoryFaktur(faktur);
    setHistoryPenugasanData([]);
    setShowHistoryPenugasanModal(true);

    const piutangId = faktur?.piutang_id || faktur?.id;
    if (!piutangId) {
      await swal.error("ID piutang tidak ditemukan.");
      return;
    }

    try {
      setLoadingHistoryPenugasan(true);
      const res = await storeSchema.actions.historyPenugasan({
        piutang_id: piutangId,
        kegiatan: firstValue(faktur, "kegiatan") || "PENAGIHAN",
      });

      if (res?.status !== true) {
        throw new Error(res?.message || "Gagal mengambil history penugasan.");
      }

      const data = res?.data;
      setHistoryPenugasanData(
        Array.isArray(data) ? data :
          Array.isArray(data?.list_data) ? data.list_data :
            Array.isArray(data?.history) ? data.history :
              data ? [data] : []
      );
    } catch (error) {
      console.error("ERROR GET HISTORY PENUGASAN:", error);
      setHistoryPenugasanData([]);
      await swal.error(error?.message || "Gagal mengambil history penugasan.");
    } finally {
      setLoadingHistoryPenugasan(false);
    }
  };

  const closeHistoryPenugasan = () => {
    if (loadingHistoryPenugasan) return;
    setShowHistoryPenugasanModal(false);
    setSelectedHistoryFaktur(null);
    setHistoryPenugasanData([]);
  };


  // ===================================================
  // HEADER TABLE
  // ===================================================

  const headerTable = [
    {
      label: "History",
      icon: <FaClipboardList />,
    },
    {
      label: "No",
      icon: <FaHashtag />,
    },
    {
      label: "No. Faktur",
      icon: <FaFileInvoiceDollar />,
    },
    {
      label: "Customer",
      icon: <FaBuilding />,
    },
    {
      label: "Penagih",
      icon: <FaUser />,
    },
    {
      label: "DPP",
      icon: <FaMoneyBillWave />,
    },
    {
      label: "PPN",
      icon: <FaMoneyBillWave />,
    },
    {
      label: "PPh",
      icon: <FaMoneyBillWave />,
    },
    {
      label: "Total Invoice",
      icon: <FaMoneyBillWave />,
    },
    {
      label: "Collections (Menunggu Verifikasi)",
      icon: <FaClock />,
    },
    {
      label: "Collections (Tidak Terverifikasi)",
      icon: <FaTimes />,
    },
    {
      label: "Collections (Terverifikasi)",
      icon: <FaCheckCircle />,
    },
    {
      label: "Saldo Piutang",
      icon: <FaMoneyBillWave />,
    },
    {
      label: "Document Date",
      icon: <FaCalendarAlt />,
    },
    {
      label: "Due Date",
      icon: <FaCalendarAlt />,
    },
    {
      label: "Status",
      icon: <FaInfoCircle />,
    },
    {
      label: "Status Verifikasi Faktur Kembali",
      icon: <FaUndoAlt />,
    },
    {
      label: "Collections Bulan Ini",
      icon: <FaMoneyBillWave />,
    },
    {
      label: "Target Bulan Ini",
      icon: <FaBullseye />,
    },
    {
      label: "Persentase Pencapaian",
      icon: <FaChartLine />,
    },
  ];


  // ===================================================
  // START END
  // ===================================================

  const startIndex =
    totalData > 0
      ? (
        currentPage -
        1
      ) *
      perPage +
      1
      : 0;


  const endIndex =
    Math.min(
      currentPage *
      perPage,
      totalData
    );


  // ===================================================
  // PAYMENT DATA
  // ===================================================

  const paymentItems =
    Array.isArray(selectedData)
      ? selectedData
      : selectedData
        ? [selectedData]
        : [];

  const getPaymentItemKey = (item, index = 0) =>
    String(item?.piutang_id ?? item?.id ?? item?.no_billing ?? item?.no_faktur ?? index);

  const handleChangePaymentNominal = (item, value, index = 0) => {
    // Ambil seluruh digit saja agar nominal selalu berupa bilangan bulat,
    // tidak berubah menjadi desimal saat input diformat dengan titik ribuan.
    const digitOnly = String(value ?? "").replace(/[^0-9]/g, "");
    const nominal = digitOnly === "" ? 0 : Number(digitOnly);
    const saldoMaksimal = Math.max(0, Math.floor(Number(
      item?.saldo_piutang ?? item?.sisa_tagihan ?? item?.nominal_tagihan ?? 0
    ) || 0));

    setPaymentNominalByInvoice((prev) => ({
      ...prev,
      [getPaymentItemKey(item, index)]: Math.min(nominal, saldoMaksimal),
    }));
  };

  const totalPayment = paymentItems.reduce(
    (total, item, index) =>
      total + (Number(paymentNominalByInvoice[getPaymentItemKey(item, index)]) || 0),
    0
  );


  // PARTIAL SUMMARY
  // ===================================================

  const partialTotalDana =
    parseNominal(
      partialPaymentAmount
    );


  const partialTotalAllocated =
    partialAllocation.reduce(
      (
        sum,
        item
      ) =>
        sum +
        Number(
          item.nominal_pembayaran ||
          0
        ),
      0
    );


  const partialRemainingTagihan =
    partialAllocation.reduce(
      (sum, item) => sum + Number(item.sisa_tagihan_setelah_bayar || 0),
      0
    );


  // ===================================================
  // RENDER
  // =====================================================

  return (
    <div className="flex flex-col gap-5">
      {/* ================================================= */}
      {/* SEARCH + FILTER */}
      {/* ================================================= */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-col lg:flex-row justify-between gap-4 items-stretch lg:items-center">
          <div className="flex items-center w-full lg:w-[460px] h-12 px-2 border border-gray-300 rounded-full bg-white shadow-sm focus-within:border-primary focus-within:ring-1 focus-within:ring-primary/20">
            <FaSearch className="ml-3 shrink-0 text-base text-gray-400" />
            <input type="text" placeholder="Cari no faktur / billing / customer / penagih..." className="h-full min-w-0 flex-1 border-0 bg-transparent px-2 text-sm text-gray-700 placeholder:text-gray-400 focus:outline-none focus:ring-0" value={keyword} onKeyDown={(e) => { if (e.key === "Enter") handleSearch(); }} onChange={(e) => setKeyword(e.target.value)} />
            <button type="button" onClick={handleSearch} title="Cari" aria-label="Cari" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-white hover:opacity-90">
              <FaSearch className="text-sm" />
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={resetFilter} className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-full border border-gray-200 bg-white text-gray-600 text-sm font-semibold hover:bg-gray-50">
              <FaFilter /> Reset Filter
            </button>
            <button type="button" onClick={handleRefresh} className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-full border border-gray-200 bg-white text-gray-600 text-sm font-semibold hover:bg-gray-50">
              <FaSyncAlt /> Refresh
            </button>
            {!['02', '04', '06'].includes(loginAccess?.role_id) && (
              <>
                <button type="button" onClick={openPartialPayment} className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-full bg-orange-500 text-white text-sm font-semibold hover:bg-orange-600 transition shadow-sm whitespace-nowrap">
                  <FaCreditCard /> Partial Payment
                </button>
                <button type="button" onClick={openPenerimaanLain} className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-full bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 transition shadow-sm whitespace-nowrap">
                  <FaMoneyBillWave /> Penerimaan Lain
                </button>
              </>
            )}
            {!['06', '04', '01', '02'].includes(loginAccess?.role_id) && (
              <button type="button" onClick={openBiayaLain} className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-full bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 transition shadow-sm whitespace-nowrap">
                <FaFileInvoiceDollar /> Biaya Lain
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <div className="w-full min-w-[190px] sm:w-[220px]">
            <label className="mb-1 block text-xs font-medium text-gray-600">Cabang</label>
            <Select isMulti options={cabangOptions} value={getSelectedFilterOptions(cabangOptions, filterCabang)} onChange={(selected) => { setFilterCabang((selected || []).map((item) => item.value)); setFilterCustomer([]); }} placeholder="Semua Cabang" closeMenuOnSelect={false} hideSelectedOptions={false} components={filterSelectComponents} styles={filterSelectStyles} />
          </div>
          <div className="w-full min-w-[190px] sm:w-[220px]">
            <label className="mb-1 block text-xs font-medium text-gray-600">Customer</label>
            <Select isMulti isDisabled={!filterCabang.length || loadingCustomerOptions} options={customerOptions} value={getSelectedFilterOptions(customerOptions, filterCustomer)} onChange={(selected) => setFilterCustomer((selected || []).map((item) => item.value))} placeholder={!filterCabang.length ? "Pilih cabang dahulu" : loadingCustomerOptions ? "Memuat Data..." : "Semua Customer"} closeMenuOnSelect={false} hideSelectedOptions={false} components={filterSelectComponents} styles={filterSelectStyles} />
          </div>
          <div className="w-full min-w-[190px] sm:w-[220px]">
            <label className="mb-1 block text-xs font-medium text-gray-600">Status Pembayaran</label>
            <Select options={[{ label: "Semua Status", value: "ALL" }, { label: "Belum Dibayar", value: "BELUM_DIBAYAR" }, { label: "Partial Payment", value: "PARTIAL" }, { label: "Menunggu Pembayaran", value: "MENUNGGU_PEMBAYARAN" }, { label: "Sudah Dibayar", value: "SUDAH_DIBAYAR" }]} value={[{ label: "Semua Status", value: "ALL" }, { label: "Belum Dibayar", value: "BELUM_DIBAYAR" }, { label: "Partial Payment", value: "PARTIAL" }, { label: "Menunggu Pembayaran", value: "MENUNGGU_PEMBAYARAN" }, { label: "Sudah Dibayar", value: "SUDAH_DIBAYAR" }].find((item) => item.value === selectedStatus)} onChange={(selected) => setSelectedStatus(selected?.value || "ALL")} placeholder="Semua Status" styles={filterSelectStyles} />
          </div>
          <div className="w-full min-w-[190px] sm:w-[220px]">
            <label className="mb-1 block text-xs font-medium text-gray-600">Status Verifikasi</label>
            <Select options={[{ label: "Semua Status Verifikasi", value: "ALL" }, { label: "Belum Diverifikasi", value: "BELUM_DIVERIFIKASI" }, { label: "Terverifikasi", value: "VERIFIED" }]} value={[{ label: "Semua Status Verifikasi", value: "ALL" }, { label: "Belum Diverifikasi", value: "BELUM_DIVERIFIKASI" }, { label: "Terverifikasi", value: "VERIFIED" }].find((item) => item.value === selectedStatusVerifikasi)} onChange={(selected) => setSelectedStatusVerifikasi(selected?.value || "ALL")} placeholder="Semua Status Verifikasi" styles={filterSelectStyles} />
          </div>
          <div className="w-full sm:w-auto">
            <label className="mb-1 block text-xs font-medium text-gray-600">Document Date</label>
            <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-full px-3 h-9 shadow-sm">
              <FaCalendarAlt className="text-primary text-sm" />
              <input type="date" value={filterStartDate} max={filterEndDate || undefined} onChange={(e) => setFilterStartDate(e.target.value)} className="h-full text-sm bg-transparent outline-none text-gray-600 w-[125px]" />
              <span className="text-gray-300">-</span>
              <input type="date" value={filterEndDate} min={filterStartDate || undefined} onChange={(e) => setFilterEndDate(e.target.value)} className="h-full text-sm bg-transparent outline-none text-gray-600 w-[125px]" />
            </div>
          </div>
          <div className="w-full sm:w-auto">
            <label className="mb-1 block text-xs font-medium text-gray-600">Periode Pembayaran</label>
            <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-full px-3 h-9 shadow-sm">
              <FaCalendarAlt className="text-primary text-sm" />
              <input
                type="month"
                value={filterPeriode}
                onChange={(e) => setFilterPeriode(e.target.value)}
                className="h-full text-sm bg-transparent outline-none text-gray-600"
              />
            </div>
          </div>
          <div className="w-full sm:w-auto flex items-end">
            <button
              type="button"
              onClick={applyFilter}
              className="inline-flex h-9 items-center justify-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-white shadow-sm transition hover:opacity-90"
            >
              <FaFilter /> Terapkan Filter
            </button>
          </div>
        </div>
      </div>

      {/* ================================================= */}
      {/* SUMMARY */}
      {/* ================================================= */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-800">Ringkasan Piutang</h3>
            <p className="text-xs text-slate-500">Ikhtisar faktur dan status collections</p>
          </div>
        </div>

        <div className="relative grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
          {/* TOTAL FAKTUR */}
          <div className="group relative min-w-0 overflow-hidden rounded-2xl border border-blue-100 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
            <div className="absolute inset-x-0 top-0 h-1 bg-blue-500" />
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Total Faktur</p>
                <p className="mt-2 text-2xl font-bold leading-tight text-slate-900">{summaryData.total_faktur ?? 0} <span className="text-sm font-medium text-slate-500">Data</span></p>
                <div className="mt-3 border-t border-slate-100 pt-2">
                  <p className="text-xs text-slate-500">Total Nominal</p>
                  <p className="mt-0.5 break-words text-lg font-bold leading-tight text-blue-700">Rp {formatNominalCard(summaryData.total_nominal_faktur ?? 0)}</p>
                </div>
              </div>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600"><FaClipboardList size={17} /></div>
            </div>
          </div>

          {/* BELUM DIBAYAR */}
          <div className="group relative min-w-0 overflow-hidden rounded-2xl border border-amber-100 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
            <div className="absolute inset-x-0 top-0 h-1 bg-amber-500" />
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Belum Dibayar</p>
                <p className="mt-2 text-2xl font-bold leading-tight text-slate-900">{summaryData.belum_dibayar ?? 0} <span className="text-sm font-medium text-slate-500">Faktur</span></p>
                <div className="mt-3 border-t border-slate-100 pt-2">
                  <p className="text-xs text-slate-500">Nominal Belum Dibayar</p>
                  <p className="mt-0.5 break-words text-lg font-bold leading-tight text-amber-700">Rp {formatNominalCard(summaryData.nominal_belum_dibayar ?? 0)}</p>
                </div>
              </div>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600"><FaClock size={17} /></div>
            </div>
          </div>

          {/* MENUNGGU VERIFIKASI */}
          <div className="group relative min-w-0 overflow-hidden rounded-2xl border border-orange-100 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
            <div className="absolute inset-x-0 top-0 h-1 bg-orange-500" />
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Collections Menunggu Verifikasi</p>
                <p className="mt-2 text-2xl font-bold leading-tight text-slate-900">{summaryData.total_data_menunggu_verifikasi ?? 0} <span className="text-sm font-medium text-slate-500">Transaksi</span></p>
                <div className="mt-3 border-t border-slate-100 pt-2">
                  <p className="text-xs text-slate-500">Total Nominal</p>
                  <p className="mt-0.5 break-words text-lg font-bold leading-tight text-orange-700">Rp {formatNominalCard(summaryData.total_collections_menunggu_verifikasi ?? 0)}</p>
                </div>
              </div>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600"><FaClock size={17} /></div>
            </div>
          </div>

          {/* TIDAK TERVERIFIKASI */}
          <div className="group relative min-w-0 overflow-hidden rounded-2xl border border-red-100 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
            <div className="absolute inset-x-0 top-0 h-1 bg-red-500" />
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Collections Tidak Terverifikasi</p>
                <p className="mt-2 text-2xl font-bold leading-tight text-slate-900">{summaryData.total_data_tidak_terverifikasi ?? 0} <span className="text-sm font-medium text-slate-500">Transaksi</span></p>
                <div className="mt-3 border-t border-slate-100 pt-2">
                  <p className="text-xs text-slate-500">Total Nominal</p>
                  <p className="mt-0.5 break-words text-lg font-bold leading-tight text-red-700">Rp {formatNominalCard(summaryData.total_collections_tidak_terverifikasi ?? 0)}</p>
                </div>
              </div>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600"><FaTimes size={17} /></div>
            </div>
          </div>

          {/* TERVERIFIKASI */}
          <div className="group relative min-w-0 overflow-hidden rounded-2xl border border-emerald-100 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
            <div className="absolute inset-x-0 top-0 h-1 bg-emerald-500" />
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Collections Terverifikasi</p>
                <p className="mt-2 text-2xl font-bold leading-tight text-slate-900">{summaryData.total_data_terverifikasi ?? 0} <span className="text-sm font-medium text-slate-500">Transaksi</span></p>
                <div className="mt-3 border-t border-slate-100 pt-2">
                  <p className="text-xs text-slate-500">Total Nominal</p>
                  <p className="mt-0.5 break-words text-lg font-bold leading-tight text-emerald-700">Rp {formatNominalCard(summaryData.total_collections_terverifikasi ?? 0)}</p>
                </div>
              </div>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600"><FaCheckCircle size={17} /></div>
            </div>
          </div>

          {/* SALDO PIUTANG */}
          <div className="group relative min-w-0 overflow-hidden rounded-2xl border border-indigo-100 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
            <div className="absolute inset-x-0 top-0 h-1 bg-indigo-500" />
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Total Saldo Piutang</p>
                <p className="mt-2 text-2xl font-bold leading-tight text-slate-900">{summaryData.total_data_saldo_piutang ?? 0} <span className="text-sm font-medium text-slate-500">Faktur</span></p>
                <div className="mt-3 border-t border-slate-100 pt-2">
                  <p className="text-xs text-slate-500">Total Nominal Saldo</p>
                  <p className="mt-0.5 break-words text-lg font-bold leading-tight text-indigo-700">Rp {formatNominalCard(summaryData.total_saldo_piutang ?? 0)}</p>
                </div>
              </div>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600"><FaMoneyBillWave size={17} /></div>
            </div>
          </div>
          {loading && (
            <div className="absolute inset-0 z-10 flex items-center justify-center rounded-2xl bg-white/75 backdrop-blur-[1px]">
              <div className="flex items-center gap-3 rounded-xl border border-blue-100 bg-white px-5 py-3 text-sm font-semibold text-blue-700 shadow-md">
                <span className="h-5 w-5 animate-spin rounded-full border-2 border-blue-200 border-t-blue-600" />
                Memuat ringkasan...
              </div>
            </div>
          )}
        </div>

        {/* PENERIMAAN LAIN - dibuat lebih ringkas */}
        {!['02', '04'].includes(loginAccess?.role_id) && (
          <button
            type="button"
            onClick={handleOpenRiwayatPenerimaanLain}
            title="Klik untuk melihat riwayat Penerimaan Lain"
            className="flex w-full items-center justify-between gap-3 rounded-xl border border-purple-200 bg-purple-50/70 px-4 py-3 text-left transition hover:border-purple-300 hover:bg-purple-50 hover:shadow-sm"
          >
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-purple-100 text-purple-700"><FaMoneyBillWave size={16} /></div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-purple-900">Penerimaan Lain</p>
                <p className="text-xs text-purple-600">{summaryData.total_data_penerimaan_lain ?? 0} transaksi <span className="mx-1 text-purple-300">•</span> Klik untuk melihat riwayat</p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <span className="hidden text-xs font-medium text-purple-600 sm:inline">Total nominal</span>
              <span className="text-sm font-bold text-purple-900">Rp {formatNominalCard(summaryData.total_penerimaan_lain ?? 0)}</span>
              <FaChevronRight className="text-xs text-purple-500" />
            </div>
          </button>
        )}
      </section>

      {/* ================================================= */}
      {/* BULK ACTION */}
      {/* ================================================= */}

      {selectedIds.length > 0 && (

        <div
          className="
            flex
            flex-col
            sm:flex-row
            items-center
            justify-between
            gap-3
            bg-blue-50
            border
            border-blue-200
            rounded-xl
            px-4
            py-3
          "
        >

          <div
            className="
              flex
              items-center
              gap-2
              text-sm
              text-blue-900
            "
          >

            <FaCheckCircle />

            <span>

              <b>
                {
                  selectedIds.length
                }
              </b>

              {" "}faktur dipilih

            </span>

          </div>


          <div
            className="
              flex
              gap-2
            "
          >

            <button
              type="button"
              onClick={() =>
                setSelectedIds([])
              }
              className="
                px-4
                py-2
                rounded-full
                border
                border-gray-300
                bg-white
                text-gray-600
                text-sm
                font-semibold
                hover:bg-gray-100
              "
            >
              Batal
            </button>


            {selectedFakturKembaliActionList.length > 0 && (
              <button
                type="button"
                onClick={() => openFakturKembali()}
                className="
                inline-flex
                items-center
                gap-2
                px-5
                py-2
                rounded-full
                border border-orange-200
                bg-orange-50
                text-orange-700
                text-sm
                font-semibold
                hover:bg-orange-100
                transition
              "
              >
                <FaUndoAlt />
                Faktur Kembali ({selectedFakturKembaliActionList.length})
              </button>
            )}

            <button
              type="button"
              onClick={() => openVerifikasiFaktur()}
              // disabled={selectedVerifikasiFakturList.length === 0}
              className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-5 py-2 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <FaCheckCircle />
              Verifikasi {selectedVerifikasiFakturList.length > 0 ? `${selectedVerifikasiFakturList.length} Faktur` : "Faktur"}
            </button>

            {selectedPayableInvoiceList.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  openPayment()
                }
                disabled={selectedPayableInvoiceList.length === 0}
                className="
                inline-flex
                items-center
                gap-2
                px-5
                py-2
                rounded-full
                bg-primary
                text-white
                text-sm
                font-semibold
                hover:opacity-90
                transition
                shadow-md
                disabled:cursor-not-allowed
                disabled:opacity-40
              "
              >

                <FaMoneyBillWave />

                Bayar Faktur (
                {
                  selectedPayableInvoiceList.length
                }
                )
              </button>
            )}

          </div>

        </div>

      )}


      {/* ================================================= */}
      {/* TABLE */}
      {/* ================================================= */}

      <div
        className={
          dimensionScreenW <
            768 &&
            check
            ? "bringToBack"
            : ""
        }
      >

        <div
          className="
            bg-white
            rounded-2xl
            shadow-xl
            overflow-hidden
            border
            border-gray-200
          "
        >

          <div
            className="
              relative
              overflow-auto
              rounded-2xl
              max-h-[65vh]
            "
          >

            {/* ============================================= */}
            {/* LOADING DATA */}
            {/* ============================================= */}
            {loading && (
              <div className="absolute inset-0 z-50 flex items-center justify-center bg-white/70 backdrop-blur-sm">
                <div className="flex flex-col items-center gap-3">
                  <span className="loading loading-spinner loading-lg text-primary" />
                  <span className="text-sm text-gray-600">
                    Memuat data faktur...
                  </span>
                </div>
              </div>
            )}

            <table
              className="
                table
                w-full
              "
            >

              {/* HEADER */}

              <thead
                className="
                  bg-primary
                  text-white
                  sticky
                  top-0
                  text-[13px]
                  z-10
                "
              >

                <tr>

                  {/* AKSI PALING PERTAMA */}

                  {!['06', '02'].includes(loginAccess?.role_id) && (
                    <>
                      <th
                        className="
                      px-4
                      py-3
                      whitespace-nowrap
                      text-center
                    "
                      >
                        <div className="flex items-center justify-center gap-2 font-semibold">
                          <FaEllipsisV />
                          Aksi
                        </div>
                      </th>

                      {/* CHECKBOX */}
                      {!['06', '02'].includes(loginAccess?.role_id) && (
                        <th
                          className="
                      px-4
                      py-3
                      w-12
                    "
                        >

                          <input
                            type="checkbox"
                            className="
                        checkbox
                        checkbox-sm
                        checkbox-white
                      "
                            checked={isAllSelected}
                            disabled={currentPageSelectableIds.length === 0}
                            onChange={handleSelectAll}
                          />

                        </th>
                      )}
                    </>
                  )}

                  {
                    headerTable.map(
                      (
                        h,
                        i
                      ) => (

                        <th
                          key={i}
                          className="
                            px-4
                            py-3
                            whitespace-nowrap
                          "
                        >

                          <div
                            className="
                              flex
                              items-center
                              gap-2
                              font-semibold
                            "
                          >

                            <span>
                              {h.icon}
                            </span>

                            {h.label}

                          </div>

                        </th>

                      )
                    )
                  }

                </tr>

              </thead>


              {/* BODY */}

              <tbody>

                {
                  paginatedData.length === 0 ? (

                    <tr>

                      <td
                        colSpan={headerTable.length + 2}
                        className="
                          text-center
                          py-16
                          text-gray-500
                        "
                      >

                        <FaFileInvoiceDollar
                          className="
                            text-4xl
                            text-gray-300
                            mx-auto
                            mb-3
                          "
                        />

                        Tidak ada data faktur

                      </td>

                    </tr>

                  ) : (

                    paginatedData.map(
                      (
                        v,
                        i
                      ) => {

                        const invoiceAmounts =
                          getDisplayInvoiceAmounts(v);
                        const historyBillingKey = String(v?.no_billing || "").trim();
                        const historyPembayaran =
                          historyPembayaranByBilling[historyBillingKey] || [];
                        const isHistoryExpanded =
                          !!expandedRows[v.id];
                        const isLoadingHistoryPembayaran =
                          !!loadingHistoryPembayaran[historyBillingKey];
                        const hasPenagih =
                          String(v?.petugas || "").trim() !== "" &&
                          String(v?.petugas || "").trim() !== "-";

                        return (
                          <React.Fragment key={v.id}>
                            <tr
                              className="
                              hover:bg-blue-50
                              transition
                              duration-200
                              border-b
                            "
                            >

                              {/* AKSI - PALING PERTAMA */}
                              {!['06', '02'].includes(loginAccess?.role_id) && (
                                <>
                                  <td
                                    className="
                                      px-4
                                      py-3
                                      whitespace-nowrap
                                      text-center
                                    "
                                  >
                                    {Number(v?.proses_verifikasi_faktur_kembali ?? 0) === 1 ? (
                                      <span className="inline-flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-700 whitespace-nowrap">
                                        <FaClock className="shrink-0" />
                                        Proses Verifikasi Pengembalian Faktur
                                      </span>
                                    ) : (
                                      <>
                                        {['04', '00', '03'].includes(loginAccess?.role_id) && (
                                          <>
                                        {
                                          Number(v?.saldo_piutang ?? 0) > 0 ? (

                                            <div className="flex items-center justify-center gap-2">

                                              {/* {getStatusVerifikasiTukar(v) === "MENUNGGU_VERIFIKASI" && ( */}
                                              {/* {v?.saldo_piutang < 1 && v?.saldo_piutang >= 0 && ( */}
                                              <button
                                                type="button"
                                                onClick={() => openVerifikasiFaktur(v)}
                                                className="inline-flex h-9 items-center justify-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
                                                title="Verifikasi Faktur"
                                                aria-label="Verifikasi Faktur"
                                              >
                                                {v?.status_verifikasi_faktur === "DITERIMA" ? (
                                                  <div className="flex items-center gap-1">
                                                    <FaCheckCircle size={14} className="text-green-500" /> Diterima
                                                  </div>
                                                ) : v?.status_verifikasi_faktur === "DITOLAK" ? (
                                                  <div className="flex items-center gap-1">
                                                    <FaTimesCircle size={14} className="text-red-500" /> Ditolak
                                                  </div>
                                                ) : (
                                                  <>
                                                    <FaCheckCircle size={14} className="text-green-500" /> / <FaTimesCircle size={14} className="text-red-500" />
                                                  </>
                                                )}
                                              </button>
                                              {/* )} */}

                                              {canUseFakturPaymentAction(v) && hasPenagih && (
                                                <button
                                                  type="button"
                                                  onClick={() => openFakturKembali(v)}
                                                  className="inline-flex h-9 items-center justify-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-3 text-xs font-semibold text-orange-700 transition hover:bg-orange-100"
                                                  title="Faktur Kembali"
                                                  aria-label="Faktur Kembali"
                                                >
                                                  <FaUndoAlt />
                                                  <span>Faktur Kembali</span>
                                                </button>
                                              )}

                                              {v?.saldo_piutang < 1 && v?.saldo_piutang >= 0 ?
                                                <span className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap bg-green-100 text-green-700`}>
                                                  <FaCheckCircle /> Sudah Lunas
                                                </span> : <>
                                                  {canUseFakturPaymentAction(v) && (
                                                    <button
                                                      type="button"
                                                      onClick={() => openPayment(v)}
                                                      className="
                                                        inline-flex
                                                        items-center
                                                        gap-2
                                                        px-4
                                                        py-2
                                                        rounded-full
                                                        bg-primary
                                                        text-white
                                                        text-xs
                                                        font-semibold
                                                        hover:opacity-90
                                                        transition
                                                        shadow-sm
                                                      "
                                                    >

                                                      <FaMoneyBillWave />

                                                      Bayar
                                                    </button>
                                                  )}

                                                  {canUseFakturPaymentAction(v) && (
                                                    <button
                                                      type="button"
                                                      onClick={() => openPartialPayment(v)}
                                                      className="
                                                        inline-flex
                                                        items-center
                                                        justify-center
                                                        w-9
                                                        h-9
                                                        rounded-full
                                                        bg-orange-50
                                                        text-orange-600
                                                        hover:bg-orange-100
                                                        transition
                                                      "
                                                      title="Partial Payment"
                                                    >

                                                      <FaCreditCard />
                                                    </button>
                                                  )}
                                                </>}

                                            </div>

                                          ) : (

                                            <div className="flex items-center justify-center gap-2">
                                              {getStatusVerifikasiTukar(v) === "MENUNGGU_VERIFIKASI" ? (
                                                <button
                                                  type="button"
                                                  onClick={() => openVerifikasiFaktur(v)}
                                                  className="inline-flex h-9 items-center justify-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
                                                  title="Verifikasi Faktur"
                                                  aria-label="Verifikasi Faktur"
                                                >
                                                  <FaCheckCircle size={14} className="text-green-500" />/<FaTimesCircle size={14} className="text-red-500" />
                                                </button>
                                              ) : (
                                                <span className="text-xs text-gray-400">Sudah dibayar</span>
                                              )}
                                            </div>

                                          )
                                        }
                                      </>
                                        )}
                                      </>
                                    )}
                                  </td>


                                  {/* CHECKBOX */}

                                  <td
                                    className="
                                px-4
                                py-3
                              "
                                  >

                                    <input
                                      type="checkbox"
                                      className="
                                  checkbox
                                  checkbox-sm
                                  checkbox-primary
                                "
                                      checked={selectedIds.includes(v.id)}
                                      disabled={!isSelectableInvoice(v) || v?.saldo_piutang < 1 && v?.saldo_piutang >= 0}
                                      onChange={() => handleSelectOne(v.id)}
                                    />

                                  </td>
                                </>
                              )}

                              {/* HISTORY PEMBAYARAN */}

                              <td
                                className="
                                px-4
                                py-3
                                whitespace-nowrap
                                text-center
                              "
                              >
                                <div className="flex items-center justify-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => openHistoryPenugasan(v)}
                                    className="inline-flex w-9 h-9 items-center justify-center rounded-full bg-indigo-50 text-indigo-700 transition hover:bg-indigo-100"
                                    title="Lihat History Penugasan"
                                    aria-label="Lihat History Penugasan"
                                  >
                                    <FaEye />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => toggleHistoryPembayaran(v)}
                                    className="
                                  inline-flex
                                  items-center
                                  justify-center
                                  w-9
                                  h-9
                                  rounded-full
                                  bg-blue-50
                                  text-primary
                                  hover:bg-blue-100
                                  transition
                                "
                                    title={
                                      isHistoryExpanded
                                        ? "Tutup History Pembayaran"
                                        : "Lihat History Pembayaran"
                                    }
                                  >
                                    {isHistoryExpanded ? (
                                      <FaChevronUp />
                                    ) : (
                                      <FaChevronDown />
                                    )}
                                  </button>
                                </div>
                              </td>

                              {/* NO */}

                              <td
                                className="
                                px-4
                                py-3
                                font-semibold
                                text-gray-700
                              "
                              >

                                {(currentPage - 1) * perPage + i + 1}

                              </td>


                              {/* FAKTUR */}

                              <td
                                className="
                                px-4
                                py-3
                                whitespace-nowrap
                              "
                              >

                                <div className="flex items-center gap-2">

                                  <div
                                    className="
                                    w-9
                                    h-9
                                    rounded-lg
                                    bg-blue-50
                                    flex
                                    items-center
                                    justify-center
                                  "
                                  >

                                    <FaFileInvoiceDollar className="text-primary" />

                                  </div>

                                  <span className="font-semibold text-primary">
                                    {v.no_faktur}
                                  </span>

                                </div>

                              </td>


                              {/* CUSTOMER */}

                              <td
                                className="
                                px-4
                                py-3
                              "
                              >

                                <div
                                  className="
                                  flex
                                  items-center
                                  gap-3
                                  min-w-[200px]
                                "
                                >

                                  <div
                                    className="
                                    w-9
                                    h-9
                                    rounded-full
                                    bg-blue-50
                                    text-primary
                                    flex
                                    items-center
                                    justify-center
                                  "
                                  >

                                    <FaBuilding />

                                  </div>

                                  <div>

                                    <p className="font-semibold text-gray-700">
                                      {v.nama_customer}
                                    </p>

                                    <p className="text-xs text-gray-400">
                                      ID: {v.customer_id}
                                    </p>

                                  </div>

                                </div>

                              </td>


                              {/* PENAGIH */}

                              <td
                                className="
                                px-4
                                py-3
                                whitespace-nowrap
                              "
                              >

                                <div className="flex items-center gap-2">

                                  <div
                                    className="
                                    w-8
                                    h-8
                                    rounded-full
                                    bg-orange-50
                                    flex
                                    items-center
                                    justify-center
                                  "
                                  >

                                    <FaUser className="text-orange-500" />

                                  </div>

                                  <span className="text-sm font-medium text-gray-700">
                                    {v.nama_penagih}
                                  </span>

                                </div>

                              </td>


                              {/* DPP */}

                              <td className="px-4 py-3 whitespace-nowrap text-right">

                                <span className="font-semibold text-gray-700">
                                  {formatRupiah(invoiceAmounts.dpp)}
                                </span>

                              </td>


                              {/* PPN */}

                              <td className="px-4 py-3 whitespace-nowrap text-right">

                                <span className="font-semibold text-gray-700">
                                  {formatRupiah(invoiceAmounts.ppn)}
                                </span>

                              </td>


                              {/* PPH */}

                              <td className="px-4 py-3 whitespace-nowrap text-right">

                                <span className="font-semibold text-gray-700">
                                  {formatRupiah(invoiceAmounts.pph)}
                                </span>

                              </td>


                              {/* TOTAL INVOICE */}

                              <td className="px-4 py-3 whitespace-nowrap text-right">

                                <span className="font-bold text-gray-700">
                                  {formatRupiah(invoiceAmounts.totalInvoice)}
                                </span>

                              </td>


                              {/* COLLECTIONS MENUNGGU VERIFIKASI */}
                              <td className="px-4 py-3 whitespace-nowrap text-right">
                                <span className="font-semibold text-amber-600">
                                  {formatRupiah(invoiceAmounts.collectionsMenungguVerifikasi)}
                                </span>
                              </td>

                              {/* COLLECTIONS TIDAK TERVERIFIKASI */}
                              <td className="px-4 py-3 whitespace-nowrap text-right">
                                <span className="font-semibold text-red-600">
                                  {formatRupiah(invoiceAmounts.collectionsTidakTerverifikasi)}
                                </span>
                              </td>

                              {/* COLLECTIONS TERVERIFIKASI */}
                              <td className="px-4 py-3 whitespace-nowrap text-right">
                                <span className="font-semibold text-green-600">
                                  {formatRupiah(invoiceAmounts.collectionsTerverifikasi)}
                                </span>
                              </td>

                              {/* SALDO PIUTANG */}

                              <td className="px-4 py-3 whitespace-nowrap text-right">

                                <span className="font-bold text-orange-600">
                                  {formatRupiah(v.saldo_piutang ?? 0)}
                                </span>

                              </td>


                              {/* DOCUMENT DATE */}

                              <td className="px-4 py-3 whitespace-nowrap">

                                <div
                                  className="
                                  flex
                                  items-center
                                  gap-2
                                  text-sm
                                  text-gray-600
                                "
                                >

                                  <FaCalendarAlt className="text-primary" />

                                  {formatDate(v.posting_date)}

                                </div>

                              </td>


                              {/* DUE DATE */}

                              <td className="px-4 py-3 whitespace-nowrap">

                                <div
                                  className="
                                  flex
                                  items-center
                                  gap-2
                                  text-sm
                                  text-gray-600
                                "
                                >

                                  <FaCalendarAlt className="text-orange-500" />

                                  {formatDate(v.due_date)}

                                </div>

                              </td>


                              {/* STATUS */}

                              <td className="px-4 py-3">
                                {renderStatus(v)}
                              </td>

                              {/* STATUS VERIFIKASI FAKTUR KEMBALI */}
                              <td className="px-4 py-3">
                                {Number(v?.proses_verifikasi_faktur_kembali ?? 0) === 1 ? (
                                  <div className="flex flex-wrap items-center gap-2 min-w-[220px]">
                                    <span className="inline-flex items-center gap-2 rounded-full bg-amber-100 px-3 py-1.5 text-xs font-semibold text-amber-700 whitespace-nowrap">
                                      <FaClock /> Menunggu Verifikasi
                                    </span>
                                  </div>
                                ) : v?.kd_status_verifikasi_faktur_kembali === "S" ? (
                                  <div className="flex flex-wrap items-center gap-2 min-w-[220px]">
                                    <span className="inline-flex items-center gap-2 rounded-full bg-green-100 px-3 py-1.5 text-xs font-semibold text-green-700 whitespace-nowrap">
                                      <FaCheckCircle /> Disetujui
                                    </span>
                                  </div>
                                ) : v?.kd_status_verifikasi_faktur_kembali === "T" ? (
                                  <div className="flex flex-wrap items-center gap-2 min-w-[220px]">
                                    <span className="inline-flex items-center gap-2 rounded-full bg-red-100 px-3 py-1.5 text-xs font-semibold text-red-700 whitespace-nowrap">
                                      <FaTimesCircle /> Ditolak
                                    </span>
                                    {v?.alasan_verifikasi_faktur_kembali && (
                                      <span className="max-w-[280px] whitespace-normal break-words text-xs text-red-600">
                                        {v.alasan_verifikasi_faktur_kembali}
                                      </span>
                                    )}
                                  </div>
                                ) : (
                                  <span className="text-xs text-gray-400">-</span>
                                )}
                              </td>

                              {/* COLLECTIONS BULAN INI */}
                              <td className="px-4 py-3 whitespace-nowrap text-right">
                                <span className="font-semibold text-green-700">
                                  {formatRupiah(v.collections_bulan_ini ?? 0)}
                                </span>
                              </td>

                              {/* TARGET BULAN INI */}
                              <td className="px-4 py-3 whitespace-nowrap text-right">
                                <span className="font-semibold text-blue-700">
                                  {formatRupiah(v.target_bulan_ini ?? 0)}
                                </span>
                              </td>

                              {/* PERSENTASE PENCAPAIAN */}
                              <td className="px-4 py-3 whitespace-nowrap text-right">
                                {(() => {
                                  const persentase = Number(v?.persentase_pencapaian ?? 0) || 0;
                                  return (
                                    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${persentase >= 100
                                      ? "bg-green-100 text-green-700"
                                      : persentase > 0
                                        ? "bg-amber-100 text-amber-700"
                                        : "bg-gray-100 text-gray-500"
                                      }`}>
                                      {persentase.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%
                                    </span>
                                  );
                                })()}
                              </td>

                            </tr>

                            {isHistoryExpanded && (
                              <tr className="bg-slate-50 border-b border-blue-100">
                                <td
                                  colSpan={headerTable.length + 2}
                                  className="px-5 py-4"
                                >
                                  <div className="w-fit rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
                                    <div className="flex items-center gap-2 px-4 py-3 bg-blue-50 border-b border-blue-100">
                                      <FaClipboardList className="text-primary" />
                                      <span className="text-sm font-semibold text-blue-900">
                                        History Pembayaran
                                      </span>
                                      <span className="text-xs text-gray-500">
                                        {isLoadingHistoryPembayaran
                                          ? "(memuat...)"
                                          : `(${historyPembayaran.length} transaksi)`}
                                      </span>
                                    </div>

                                    {isLoadingHistoryPembayaran ? (
                                      <div className="px-4 py-6 text-center text-sm text-gray-500">
                                        Memuat history pembayaran...
                                      </div>
                                    ) : historyPembayaran.length === 0 ? (
                                      <div className="px-4 py-6 text-center text-sm text-gray-400">
                                        Belum ada history pembayaran.
                                      </div>
                                    ) : (
                                      <div className="overflow-x-auto">
                                        <table className="w-fit text-sm">
                                          <thead className="bg-gray-50">
                                            <tr>
                                              <th className="px-4 py-3 text-left font-semibold text-gray-600 whitespace-nowrap">
                                                Tanggal
                                              </th>
                                              <th className="px-4 py-3 text-left font-semibold text-gray-600 whitespace-nowrap">
                                                Verifikator Terakhir
                                              </th>
                                              <th className="px-4 py-3 text-left font-semibold text-gray-600 whitespace-nowrap">
                                                Role Verifikator
                                              </th>
                                              <th className="px-4 py-3 text-right font-semibold text-gray-600 whitespace-nowrap">
                                                Nominal
                                              </th>
                                              <th className="px-4 py-3 text-left font-semibold text-gray-600 whitespace-nowrap">
                                                Metode
                                              </th>
                                              <th className="px-4 py-3 text-left font-semibold text-gray-600 whitespace-nowrap">
                                                Status Verifikasi
                                              </th>
                                              <th className="px-4 py-3 text-left font-semibold text-gray-600 whitespace-nowrap">
                                                Tanggal Verifikasi
                                              </th>
                                              <th className="px-4 py-3 text-left font-semibold text-gray-600 whitespace-nowrap">
                                                Keterangan
                                              </th>
                                            </tr>
                                          </thead>
                                          <tbody>
                                            {historyPembayaran.map((history, historyIndex) => {
                                              const verification = String(history?.status_verifikasi || "").toUpperCase();
                                              const isVerified =
                                                verification === "VERIFIED" ||
                                                verification === "SUDAH_DIVERIFIKASI" ||
                                                verification === "TERVERIFIKASI" ||
                                                verification === "APPROVED" ||
                                                verification === "SUDAH_VERIFIKASI";
                                              const isRejected =
                                                verification === "DITOLAK" ||
                                                verification === "REJECTED";

                                              return (
                                                <tr
                                                  key={history?.id ?? `${v.id}-history-${historyIndex}`}
                                                  className="border-t border-gray-100 hover:bg-blue-50/50"
                                                >
                                                  <td className="px-4 py-3 whitespace-nowrap text-gray-700">
                                                    {formatDate(history?.tanggal)}
                                                  </td>
                                                  <td className="px-4 py-3 whitespace-nowrap text-gray-700">
                                                    {history?.created_by}
                                                  </td>
                                                  <td className="px-4 py-3 whitespace-nowrap text-gray-700">
                                                    {history?.role_user}
                                                  </td>
                                                  <td className="px-4 py-3 whitespace-nowrap text-right font-semibold text-green-600">
                                                    {formatRupiah(history?.nominal || 0)}
                                                  </td>
                                                  <td className="px-4 py-3 whitespace-nowrap">
                                                    <span className="inline-flex items-center px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold">
                                                      {history?.metode || "-"}
                                                    </span>
                                                  </td>
                                                  <td className="px-4 py-3 whitespace-nowrap">
                                                    <span
                                                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${isVerified
                                                        ? "bg-green-100 text-green-700"
                                                        : isRejected
                                                          ? "bg-red-100 text-red-700"
                                                          : "bg-amber-100 text-amber-700"
                                                        }`}
                                                    >
                                                      <FaCheckCircle />
                                                      {history?.status_verifikasi || "-"}
                                                    </span>
                                                  </td>
                                                  <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-700">
                                                    {history?.tanggal_verifikasi || "-"}
                                                  </td>
                                                  <td className="px-4 py-3 text-sm text-gray-700 min-w-[180px]">
                                                    {history?.keterangan || "-"}
                                                  </td>
                                                </tr>
                                              );
                                            })}
                                          </tbody>
                                        </table>
                                      </div>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            )}

                          </React.Fragment>
                        );

                      }
                    )

                  )
                }

              </tbody>

            </table>

          </div>


          {/* ================================================= */}
          {/* FOOTER */}
          {/* ================================================= */}

          <div
            className="
              border-t
              border-gray-100
              bg-slate-50
              py-4
              px-5
            "
          >

            <div
              className="
                flex
                flex-col
                lg:flex-row
                gap-4
                lg:items-center
                lg:justify-between
              "
            >

              <div
                className="
                  flex
                  items-center
                  gap-5
                  flex-wrap
                "
              >

                <div
                  className="
                    text-sm
                    text-gray-600
                  "
                >

                  Showing{" "}

                  <span
                    className="
                      font-semibold
                    "
                  >
                    {
                      startIndex
                    }
                  </span>

                  {" "}to{" "}

                  <span
                    className="
                      font-semibold
                    "
                  >
                    {
                      endIndex
                    }
                  </span>

                  {" "}of{" "}

                  <span
                    className="
                      font-semibold
                    "
                  >
                    {
                      totalData
                    }
                  </span>

                  {" "}entries

                </div>


                <div
                  className="
                    flex
                    items-center
                    gap-2
                  "
                >

                  <span
                    className="
                      text-sm
                      text-gray-600
                    "
                  >
                    Rows:
                  </span>

                  <select
                    className="
                      select
                      select-bordered
                      select-sm
                      bg-white
                      rounded-full
                    "
                    value={
                      perPage
                    }
                    onChange={
                      e =>
                        setPerPage(
                          parseInt(
                            e.target.value
                          )
                        )
                    }
                  >

                    <option value="5">
                      5
                    </option>

                    <option value="10">
                      10
                    </option>

                    <option value="25">
                      25
                    </option>

                    <option value="50">
                      50
                    </option>

                  </select>

                </div>

              </div>


              {
                totalPage >
                0 && (

                  <ReactPaginate
                    breakLabel="..."
                    previousLabel="←"
                    nextLabel="→"
                    pageCount={
                      totalPage
                    }
                    onPageChange={
                      e =>
                        setCurrentPage(
                          e.selected +
                          1
                        )
                    }
                    forcePage={
                      currentPage -
                      1
                    }
                    className="
                      flex
                      items-center
                      gap-2
                    "
                    activeClassName="
                      !bg-primary
                      !text-white
                      !border-primary
                    "
                    pageClassName="
                      min-w-9
                      h-9
                      border
                      border-gray-300
                      rounded-full
                      flex
                      items-center
                      justify-center
                      bg-white
                      hover:bg-blue-50
                    "
                    pageLinkClassName="
                      w-full
                      h-full
                      flex
                      items-center
                      justify-center
                      px-3
                    "
                    previousClassName="
                      min-w-9
                      h-9
                      border
                      border-gray-300
                      rounded-full
                      bg-white
                    "
                    nextClassName="
                      min-w-9
                      h-9
                      border
                      border-gray-300
                      rounded-full
                      bg-white
                    "
                    previousLinkClassName="
                      w-full
                      h-full
                      flex
                      items-center
                      justify-center
                    "
                    nextLinkClassName="
                      w-full
                      h-full
                      flex
                      items-center
                      justify-center
                    "
                    breakClassName="
                      px-2
                      text-gray-500
                    "
                    disabledClassName="
                      opacity-50
                      cursor-not-allowed
                    "
                  />

                )
              }

            </div>

          </div>

        </div>

      </div>


      {/* ================================================= */}
      {/* FULL PAYMENT MODAL */}
      {/* ================================================= */}

      {
        showPaymentModal && (

          <div
            className="
              fixed
              inset-0
              z-[500]
              bg-black/40
              backdrop-blur-sm
              flex
              items-center
              justify-center
              p-4
            "
            onClick={
              closePayment
            }
          >

            <div
              className="
                bg-white
                rounded-2xl
                shadow-2xl
                w-full
                max-w-5xl
                max-h-[90vh]
                overflow-y-auto
              "
              onClick={
                e =>
                  e.stopPropagation()
              }
            >

              {/* HEADER */}

              <div
                className="
                  bg-primary
                  px-6
                  py-4
                  text-white
                  sticky
                  top-0
                  z-10
                "
              >

                <div
                  className="
                    flex
                    items-center
                    justify-between
                  "
                >

                  <div
                    className="
                      flex
                      items-center
                      gap-3
                    "
                  >

                    <div
                      className="
                        w-10
                        h-10
                        rounded-xl
                        bg-white/15
                        flex
                        items-center
                        justify-center
                      "
                    >

                      <FaMoneyBillWave />

                    </div>

                    <div>

                      <h3
                        className="
                          font-bold
                          text-lg
                        "
                      >
                        Bayar Sekarang
                      </h3>

                      <p
                        className="
                          text-xs
                          text-blue-100
                        "
                      >

                        {
                          paymentItems.length >
                            1
                            ? `${paymentItems.length} faktur dipilih`
                            : "Pembayaran faktur"
                        }

                      </p>

                    </div>

                  </div>


                  <button
                    type="button"
                    onClick={
                      closePayment
                    }
                    className="
                      w-9
                      h-9
                      rounded-full
                      hover:bg-white/10
                      flex
                      items-center
                      justify-center
                    "
                  >

                    <FaTimes />

                  </button>

                </div>

              </div>


              {/* BODY */}

              <div
                className="
                  p-5
                  grid
                  grid-cols-1
                  lg:grid-cols-2
                  gap-5
                "
              >

                {/* LEFT */}

                <div
                  className="
                    flex
                    flex-col
                    gap-4
                  "
                >

                  {/* DETAIL */}

                  <div
                    className="
                      rounded-2xl
                      bg-gray-50
                      border
                      border-gray-100
                      p-5
                    "
                  >

                    <div
                      className="
                        flex
                        items-center
                        gap-2
                        mb-4
                      "
                    >

                      <FaFileInvoiceDollar
                        className="
                          text-primary
                        "
                      />

                      <h3
                        className="
                          font-bold
                          text-gray-700
                        "
                      >
                        Detail Faktur
                      </h3>

                    </div>


                    {
                      paymentItems.length ===
                        1 ? (

                        <div
                          className="
                            grid
                            grid-cols-2
                            gap-y-3
                            text-sm
                          "
                        >

                          <span
                            className="
                              text-gray-500
                            "
                          >
                            Nomor Faktur
                          </span>

                          <span
                            className="
                              text-right
                              font-semibold
                              text-gray-700
                            "
                          >
                            {
                              paymentItems[0]
                                .no_faktur
                            }
                          </span>


                          <span
                            className="
                              text-gray-500
                            "
                          >
                            Customer ID
                          </span>

                          <span
                            className="
                              text-right
                              font-semibold
                              text-gray-700
                            "
                          >
                            {
                              paymentItems[0]
                                .customer_id
                            }
                          </span>


                          <span
                            className="
                              text-gray-500
                            "
                          >
                            Nama Customer
                          </span>

                          <span
                            className="
                              text-right
                              font-semibold
                              text-gray-700
                            "
                          >
                            {
                              paymentItems[0]
                                .nama_customer
                            }
                          </span>


                          <span
                            className="
                              text-gray-500
                            "
                          >
                            Nominal Tagihan
                          </span>

                          <span
                            className="
                              text-right
                              font-bold
                              text-primary
                            "
                          >
                            {
                              formatRupiah(
                                getDisplayInvoiceAmounts(
                                  paymentItems[0]
                                ).saldoPiutang
                              )
                            }
                          </span>

                        </div>

                      ) : (

                        <div
                          className="
                            flex
                            flex-col
                            gap-3
                          "
                        >

                          {
                            paymentItems.map(
                              item => (

                                <div
                                  key={
                                    item.id
                                  }
                                  className="
                                    bg-white
                                    rounded-xl
                                    border
                                    p-3
                                  "
                                >

                                  <div
                                    className="
                                      flex
                                      justify-between
                                      gap-3
                                    "
                                  >

                                    <div>

                                      <p
                                        className="
                                          text-xs
                                          text-gray-400
                                        "
                                      >
                                        No. Faktur
                                      </p>

                                      <p
                                        className="
                                          font-bold
                                          text-primary
                                        "
                                      >
                                        {
                                          item.no_faktur
                                        }
                                      </p>

                                    </div>

                                    <div
                                      className="
                                        text-right
                                      "
                                    >

                                      <p
                                        className="
                                          text-xs
                                          text-gray-400
                                        "
                                      >
                                        Nominal Tagihan
                                      </p>

                                      <p
                                        className="
                                          font-bold
                                          text-gray-700
                                        "
                                      >
                                        {
                                          formatRupiah(
                                            getDisplayInvoiceAmounts(item).saldoPiutang
                                          )
                                        }
                                      </p>

                                    </div>

                                  </div>

                                  <p
                                    className="
                                      text-xs
                                      text-gray-500
                                      mt-1
                                    "
                                  >
                                    {
                                      item.nama_customer
                                    }
                                  </p>

                                </div>

                              )
                            )
                          }

                        </div>

                      )
                    }

                    <div className="mt-4 space-y-3 border-t border-gray-200 pt-4">
                      <p className="text-sm font-semibold text-gray-700">
                        Nominal Pembayaran per Billing
                      </p>
                      {paymentItems.map((item, index) => {
                        const itemKey = getPaymentItemKey(item, index);
                        const nominal = paymentNominalByInvoice[itemKey] ?? 0;
                        return (
                          <div key={itemKey} className="rounded-xl border border-gray-200 bg-white p-3">
                            <div className="mb-2 flex items-center justify-between gap-3">
                              <span className="text-xs font-medium text-gray-500">
                                Billing: {item?.no_billing || item?.no_faktur || "-"}
                              </span>
                              <span className="text-xs text-gray-500">
                                Sisa: {formatRupiah(item?.saldo_piutang ?? item?.sisa_tagihan ?? item?.nominal_tagihan ?? 0)}
                              </span>
                            </div>
                            <label className="mb-1 block text-xs font-semibold text-gray-600">
                              Nominal Pembayaran
                            </label>
                            <div className="relative">
                              <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm font-semibold text-gray-500">
                                Rp
                              </span>
                              <input
                                type="text"
                                inputMode="numeric"
                                value={formatInputNominal(nominal)}
                                onChange={(e) =>
                                  handleChangePaymentNominal(item, e.target.value, index)
                                }
                                placeholder="0"
                                className="input input-bordered input-sm w-full rounded-lg bg-white pl-10 text-right font-semibold"
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>

                  </div>


                  {/* PENAGIH */}

                  <div
                    className="
                      rounded-2xl
                      bg-gray-50
                      border
                      border-gray-100
                      p-5
                    "
                  >

                    <h3
                      className="
                        font-bold
                        text-gray-700
                        mb-4
                      "
                    >
                      Informasi Penagih
                    </h3>

                    <div
                      className="
                        flex
                        justify-between
                        text-sm
                      "
                    >

                      <span
                        className="
                          text-gray-500
                        "
                      >
                        Nama
                      </span>

                      <span
                        className="
                          font-semibold
                          text-gray-700
                        "
                      >
                        {
                          paymentItems.length ===
                            1
                            ? paymentItems[0]
                              .nama_penagih
                            : "Multi Faktur"
                        }
                      </span>

                    </div>

                  </div>


                  {/* PAYMENT METHOD */}

                  <div
                    className="
                      rounded-2xl
                      bg-gray-50
                      border
                      border-gray-100
                      p-5
                    "
                  >

                    <h3
                      className="
                        font-bold
                        text-gray-700
                        mb-4
                      "
                    >
                      Pilih Metode Pembayaran
                    </h3>


                    {/* DIRECT */}

                    <button
                      type="button"
                      onClick={() =>
                        setPaymentMethod(
                          "DIRECT_TRANSFER"
                        )
                      }
                      className={`
                        w-full
                        flex
                        items-center
                        justify-between
                        p-4
                        rounded-xl
                        border
                        mb-3
                        transition
                        ${paymentMethod ===
                          "DIRECT_TRANSFER"
                          ? "border-orange-400 bg-orange-50"
                          : "border-gray-200 bg-white"
                        }
                      `}
                    >

                      <div
                        className="
                          flex
                          items-center
                          gap-3
                        "
                      >

                        <div
                          className="
                            w-10
                            h-10
                            rounded-xl
                            bg-blue-50
                            flex
                            items-center
                            justify-center
                          "
                        >

                          <FaUniversity
                            className="
                              text-primary
                            "
                          />

                        </div>

                        <div
                          className="
                            text-left
                          "
                        >

                          <p
                            className="
                              font-semibold
                              text-gray-700
                            "
                          >
                            Direct Transfer
                          </p>

                          <p
                            className="
                              text-xs
                              text-gray-400
                            "
                          >
                            Pilih bank tujuan
                          </p>

                        </div>

                      </div>


                      {
                        paymentMethod ===
                        "DIRECT_TRANSFER" && (

                          <FaCheckCircle
                            className="
                              text-orange-500
                            "
                          />

                        )
                      }

                    </button>


                    {/* PEMBEBANAN AFILIASI */}

                    <button
                      type="button"
                      onClick={() =>
                        setPaymentMethod(
                          "PEMBEBANAN_AFILIASI"
                        )
                      }
                      className={`
                        w-full
                        flex
                        items-center
                        justify-between
                        p-4
                        rounded-xl
                        border
                        mb-3
                        transition
                        ${paymentMethod ===
                          "PEMBEBANAN_AFILIASI"
                          ? "border-orange-400 bg-orange-50"
                          : "border-gray-200 bg-white"
                        }
                      `}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center">
                          <FaBuilding className="text-indigo-500" />
                        </div>
                        <div className="text-left">
                          <p className="font-semibold text-gray-700">
                            Pembebanan Afiliasi
                          </p>
                          <p className="text-xs text-gray-400">
                            Pembayaran melalui pembebanan ke afiliasi
                          </p>
                        </div>
                      </div>
                      {paymentMethod === "PEMBEBANAN_AFILIASI" && (
                        <FaCheckCircle className="text-orange-500" />
                      )}
                    </button>

                    {/* SSP */}

                    <button
                      type="button"
                      onClick={() =>
                        setPaymentMethod(
                          "SSP"
                        )
                      }
                      className={`
                        w-full
                        flex
                        items-center
                        justify-between
                        p-4
                        rounded-xl
                        border
                        mb-3
                        transition
                        ${paymentMethod ===
                          "SSP"
                          ? "border-orange-400 bg-orange-50"
                          : "border-gray-200 bg-white"
                        }
                      `}
                    >

                      <div
                        className="
                          flex
                          items-center
                          gap-3
                        "
                      >

                        <div
                          className="
                            w-10
                            h-10
                            rounded-xl
                            bg-purple-50
                            flex
                            items-center
                            justify-center
                          "
                        >

                          <FaFileInvoiceDollar
                            className="
                              text-purple-500
                            "
                          />

                        </div>

                        <div
                          className="
                            text-left
                          "
                        >

                          <p
                            className="
                              font-semibold
                              text-gray-700
                            "
                          >
                            Surat Setor Pajak
                          </p>

                          <p
                            className="
                              text-xs
                              text-gray-400
                            "
                          >
                            Pembayaran melalui Surat Setor Pajak
                          </p>

                        </div>

                      </div>


                      {
                        paymentMethod ===
                        "SSP" && (

                          <FaCheckCircle
                            className="
                              text-orange-500
                            "
                          />

                        )
                      }

                    </button>


                    {/* CASH */}

                    <button
                      type="button"
                      onClick={() =>
                        setPaymentMethod(
                          "CASH"
                        )
                      }
                      className={`
                        w-full
                        flex
                        items-center
                        justify-between
                        p-4
                        rounded-xl
                        border
                        transition
                        ${paymentMethod ===
                          "CASH"
                          ? "border-orange-400 bg-orange-50"
                          : "border-gray-200 bg-white"
                        }
                      `}
                    >

                      <div
                        className="
                          flex
                          items-center
                          gap-3
                        "
                      >

                        <div
                          className="
                            w-10
                            h-10
                            rounded-xl
                            bg-green-50
                            flex
                            items-center
                            justify-center
                          "
                        >

                          <FaCashRegister
                            className="
                              text-green-500
                            "
                          />

                        </div>

                        <div
                          className="
                            text-left
                          "
                        >

                          <p
                            className="
                              font-semibold
                              text-gray-700
                            "
                          >
                            Cash
                          </p>

                          <p
                            className="
                              text-xs
                              text-gray-400
                            "
                          >
                            Uang tunai diserahkan ke Collector
                          </p>

                        </div>

                      </div>


                      {
                        paymentMethod ===
                        "CASH" && (

                          <FaCheckCircle
                            className="
                              text-orange-500
                            "
                          />

                        )
                      }

                    </button>

                    {/* PARTIAL PAYMENT sementara dinonaktifkan dari modal Bayar Sekarang.
                    {canUsePartialPayment && (
                      <button
                        type="button"
                        onClick={() => handleSelectPaymentMethod("PARTIAL_PAYMENT")}
                        className="w-full flex items-center justify-between p-4 rounded-xl border mt-3"
                      >
                        <div className="flex items-center gap-3">
                          <FaCreditCard className="text-orange-500" />
                          <div className="text-left">
                            <p className="font-semibold text-gray-700">Partial Payment</p>
                            <p className="text-xs text-gray-400">
                              Pembayaran sebagian untuk customer yang sama
                            </p>
                          </div>
                        </div>
                      </button>
                    )}
                    */}

                    {paymentSelection.length > 1 &&
                      !canUsePartialPayment && (
                        <div
                          className="
                            mt-3
                            rounded-xl
                            border
                            border-amber-200
                            bg-amber-50
                            px-4
                            py-3
                          "
                        >
                          <p className="text-xs font-semibold text-amber-700">
                            Partial Payment tidak tersedia
                          </p>

                          <p className="text-xs text-amber-600 mt-1">
                            Faktur yang dipilih berasal dari customer
                            yang berbeda. Pilih faktur dari 1 customer
                            yang sama.
                          </p>
                        </div>
                      )}

                    {paymentMethod === "PARTIAL_PAYMENT" &&
                      canUsePartialPayment && (
                        <div
                          className="
                            mt-4
                            rounded-2xl
                            border
                            border-orange-100
                            bg-orange-50
                            p-4
                          "
                        >
                          <div
                            className="
                              flex
                              items-start
                              justify-between
                              gap-3
                              mb-4
                            "
                          >
                            <div>
                              <p className="font-bold text-gray-700">
                                Alokasi Pembayaran
                              </p>

                              <p className="text-xs text-gray-500 mt-1">
                                Customer:{" "}
                                <span className="font-semibold">
                                  {selectedPaymentCustomerName}
                                </span>
                              </p>
                            </div>

                            <span
                              className="
                                text-xs
                                font-semibold
                                px-3
                                py-1
                                rounded-full
                                bg-white
                                text-orange-600
                                border
                                border-orange-200
                              "
                            >
                              {selectedPaymentInvoices.length} Faktur
                            </span>
                          </div>

                          <label className="block text-xs font-semibold text-gray-600 mb-2">
                            Nominal Pembayaran
                          </label>

                          <div className="relative mb-4">
                            <span
                              className="
                                absolute
                                left-4
                                top-1/2
                                -translate-y-1/2
                                text-gray-500
                                font-semibold
                              "
                            >
                              Rp
                            </span>

                            <input
                              type="text"
                              inputMode="numeric"
                              value={formatInputNominal(
                                paymentPartialAmount
                              )}
                              onChange={(e) => {
                                const value =
                                  e.target.value.replace(
                                    /\D/g,
                                    ""
                                  );

                                setPaymentPartialAmount(value);
                                setPaymentAllocation({});
                                setShowPaymentAllocation(false);
                              }}
                              placeholder="0"
                              className="
                                input
                                input-bordered
                                w-full
                                bg-white
                                rounded-xl
                                pl-12
                                font-bold
                                text-primary
                              "
                            />
                          </div>

                          <div
                            className="
                              grid
                              grid-cols-2
                              gap-3
                              mb-4
                            "
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setPaymentAllocationMode("MANUAL");
                                setPaymentAllocation({});
                                setShowPaymentAllocation(false);
                              }}
                              className={`
                                rounded-xl
                                border
                                px-4
                                py-3
                                text-left
                                transition
                                ${paymentAllocationMode === "MANUAL"
                                  ? "border-primary bg-blue-50"
                                  : "border-gray-200 bg-white"
                                }
                              `}
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-gray-700 text-sm">
                                  Manual
                                </span>

                                {paymentAllocationMode === "MANUAL" && (
                                  <FaCheckCircle className="text-primary" />
                                )}
                              </div>

                              <p className="text-[11px] text-gray-500 mt-1">
                                Atur nominal per faktur
                              </p>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setPaymentAllocationMode("SYSTEM");
                                setPaymentAllocation({});
                                setShowPaymentAllocation(false);
                              }}
                              className={`
                                rounded-xl
                                border
                                px-4
                                py-3
                                text-left
                                transition
                                ${paymentAllocationMode === "SYSTEM"
                                  ? "border-primary bg-blue-50"
                                  : "border-gray-200 bg-white"
                                }
                              `}
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-gray-700 text-sm">
                                  Otomatis
                                </span>

                                {paymentAllocationMode === "SYSTEM" && (
                                  <FaCheckCircle className="text-primary" />
                                )}
                              </div>

                              <p className="text-[11px] text-gray-500 mt-1">
                                Alokasi otomatis berdasarkan urutan faktur
                              </p>
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={handleShowPaymentAllocation}
                            className="
                              w-full
                              inline-flex
                              items-center
                              justify-center
                              gap-2
                              px-4
                              py-3
                              rounded-xl
                              bg-primary
                              text-white
                              text-sm
                              font-semibold
                              hover:opacity-90
                              transition
                              shadow-sm
                            "
                          >
                            <FaCreditCard />
                            Tampilkan Alokasi Pembayaran
                          </button>

                          {showPaymentAllocation && (
                            <div
                              className="
                                mt-4
                                rounded-xl
                                border
                                border-gray-200
                                bg-white
                                overflow-hidden
                              "
                            >
                              <div
                                className="
                                  px-4
                                  py-3
                                  bg-gray-50
                                  border-b
                                  border-gray-200
                                  flex
                                  items-center
                                  justify-between
                                  gap-3
                                "
                              >
                                <div>
                                  <p className="text-sm font-bold text-gray-700">
                                    Detail Alokasi
                                  </p>

                                  <p className="text-[11px] text-gray-500">
                                    {paymentAllocationMode === "MANUAL"
                                      ? "Atur nominal pembayaran pada setiap faktur."
                                      : "Pembayaran dialokasikan otomatis dari faktur teratas."}
                                  </p>
                                </div>

                                {paymentAllocationMode === "SYSTEM" && (
                                  <button
                                    type="button"
                                    onClick={handleAutoAllocatePayment}
                                    className="text-xs font-semibold text-primary hover:underline"
                                  >
                                    Hitung Ulang
                                  </button>
                                )}
                              </div>

                              <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                  <thead className="bg-gray-50">
                                    <tr>
                                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500">
                                        No. Faktur
                                      </th>

                                      <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500">
                                        Sisa Tagihan
                                      </th>

                                      <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500">
                                        Alokasi
                                      </th>

                                      <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500">
                                        Sisa Setelah Bayar
                                      </th>
                                    </tr>
                                  </thead>

                                  <tbody>
                                    {selectedPaymentInvoices.map((invoice) => {
                                      const sisa = Number(
                                        invoice?.sisa_tagihan ??
                                        invoice?.nominal_tagihan ??
                                        0
                                      );

                                      const allocated = Number(
                                        paymentAllocation[
                                        invoice.no_faktur
                                        ] || 0
                                      );

                                      return (
                                        <tr
                                          key={invoice.id}
                                          className="border-t border-gray-100"
                                        >
                                          <td className="px-4 py-3">
                                            <p className="font-semibold text-primary">
                                              {invoice.no_faktur}
                                            </p>
                                          </td>

                                          <td className="px-4 py-3 text-right font-semibold text-gray-700">
                                            {formatRupiah(sisa)}
                                          </td>

                                          <td className="px-4 py-3">
                                            <input
                                              type="text"
                                              inputMode="numeric"
                                              disabled={
                                                paymentAllocationMode === "SYSTEM"
                                              }
                                              value={formatInputNominal(
                                                allocated
                                              )}
                                              onChange={(e) =>
                                                handleManualAllocationChange(
                                                  invoice.no_faktur,
                                                  e.target.value.replace(
                                                    /\D/g,
                                                    ""
                                                  )
                                                )
                                              }
                                              className="input input-bordered input-sm w-full min-w-[150px] bg-white text-right font-semibold"
                                            />
                                          </td>

                                          <td className="px-4 py-3 text-right font-bold text-orange-600">
                                            {formatRupiah(
                                              Math.max(
                                                0,
                                                sisa - allocated
                                              )
                                            )}
                                          </td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>

                              <div
                                className="
                                  border-t
                                  border-gray-200
                                  bg-gray-50
                                  p-4
                                "
                              >
                                <div
                                  className="
                                    grid
                                    grid-cols-1
                                    sm:grid-cols-3
                                    gap-3
                                  "
                                >
                                  <div className="rounded-xl bg-white border border-gray-200 p-3">
                                    <p className="text-[11px] text-gray-500">
                                      Total Saldo Piutang
                                    </p>
                                    <p className="font-bold text-gray-700 mt-1">
                                      {formatRupiah(
                                        totalSelectedPayment
                                      )}
                                    </p>
                                  </div>

                                  <div className="rounded-xl bg-white border border-gray-200 p-3">
                                    <p className="text-[11px] text-gray-500">
                                      Total Alokasi
                                    </p>
                                    <p className="font-bold text-primary mt-1">
                                      {formatRupiah(
                                        allocatedPaymentTotal
                                      )}
                                    </p>
                                  </div>

                                  <div className="rounded-xl bg-white border border-gray-200 p-3">
                                    <p className="text-[11px] text-gray-500">
                                      Sisa Dana
                                    </p>
                                    <p className="font-bold text-green-600 mt-1">
                                      {formatRupiah(
                                        Math.max(
                                          0,
                                          parseNominal(
                                            paymentPartialAmount
                                          ) -
                                          allocatedPaymentTotal
                                        )
                                      )}
                                    </p>
                                  </div>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      )}


                  </div>

                </div>


                {/* RIGHT */}

                <div
                  className="
                    flex
                    flex-col
                    gap-4
                  "
                >

                  <div
                    className="
                      rounded-2xl
                      bg-gray-50
                      border
                      border-gray-100
                      p-5
                    "
                  >

                    <h3
                      className="
                        font-bold
                        text-gray-700
                        mb-4
                      "
                    >
                      Upload Bukti Bayar
                    </h3>


                    <div
                      className="
                        flex
                        justify-between
                        text-sm
                        mb-4
                      "
                    >

                      <span
                        className="
                          text-gray-500
                        "
                      >
                        Metode Pembayaran
                      </span>

                      <span
                        className="
                          font-semibold
                        "
                      >
                        {
                          paymentMethod ===
                            "PARTIAL_PAYMENT"
                            ? "Partial Payment"
                            : paymentMethod ===
                              "DIRECT_TRANSFER"
                              ? "Direct Transfer"
                              : paymentMethod ===
                                "GIRO"
                                ? "Giro"
                                : paymentMethod ===
                                  "MENUNGGU_PEMBAYARAN"
                                  ? "Menunggu Pembayaran"
                                  : paymentMethod ===
                                    "SSP"
                                    ? "Surat Setor Pajak"
                                    : paymentMethod ===
                                      "PEMBEBANAN_AFILIASI"
                                      ? "Pembebanan Afiliasi"
                                      : "Cash"
                        }
                      </span>

                    </div>


                    <div
                      className="
                        flex
                        justify-between
                        text-sm
                        mb-4
                      "
                    >

                      <span
                        className="
                          text-gray-500
                        "
                      >
                        Jumlah Bayar
                      </span>

                      <span
                        className="
                          font-bold
                          text-primary
                        "
                      >
                        {
                          formatRupiah(
                            totalPayment
                          )
                        }
                      </span>

                    </div>


                    {/* NOMOR PARK DOKUMEN SAP */}
                    {paymentMethod === "PEMBEBANAN_AFILIASI" && (
                      <div className="mb-4">
                        <label className="mb-2 block text-sm font-semibold text-gray-600">
                          Nomor Park Dokumen SAP <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          value={nomorParkDokumenSAP}
                          onChange={(e) => setNomorParkDokumenSAP(e.target.value)}
                          placeholder="Masukkan Nomor Park Dokumen SAP"
                          className="input input-bordered w-full rounded-xl bg-white"
                          required
                        />
                      </div>
                    )}

                    {/* NAMA BANK DIRECT TRANSFER */}
                    {paymentMethod === "DIRECT_TRANSFER" && (
                      <div className="mb-4">
                        <label className="mb-2 block text-sm font-semibold text-gray-600">
                          Nama Bank <span className="text-red-500">*</span>
                        </label>
                        <Select
                          options={bankOptions}
                          value={bankOptions.find((item) => String(item.value) === String(namaBankPembayaran)) || null}
                          onChange={(selected) => setNamaBankPembayaran(selected?.value || "")}
                          placeholder="Pilih bank"
                          styles={filterSelectStyles}
                          isClearable
                        />
                      </div>
                    )}

                    {/* GIRO DATE */}

                    {
                      paymentMethod ===
                      "GIRO" && (

                        <div
                          className="
                            mb-4
                          "
                        >

                          <label
                            className="
                              text-sm
                              text-gray-500
                              mb-2
                              block
                            "
                          >
                            Tanggal Jatuh Tempo Giro
                          </label>

                          <input
                            type="date"
                            value={
                              dueDateGiro
                            }
                            onChange={
                              e =>
                                setDueDateGiro(
                                  e.target.value
                                )
                            }
                            className="
                              input
                              input-bordered
                              w-full
                              bg-white
                              rounded-xl
                            "
                          />

                        </div>

                      )
                    }


                    {/* RENCANA PEMBAYARAN */}

                    {
                      paymentMethod ===
                      "MENUNGGU_PEMBAYARAN" && (
                        <div className="mb-4">
                          <label className="text-sm text-gray-500 mb-2 block">
                            Tanggal Rencana Pembayaran
                          </label>
                          <input
                            type="date"
                            value={plannedPaymentDate}
                            onChange={(e) =>
                              setPlannedPaymentDate(e.target.value)
                            }
                            className="input input-bordered w-full bg-white rounded-xl"
                          />
                          <p className="text-xs text-gray-400 mt-2">
                            Tanggal rencana pembayaran oleh customer.
                          </p>
                        </div>
                      )
                    }


                    {/* UPLOAD */}

                    <label
                      className="
                        border-2
                        border-dashed
                        border-gray-300
                        rounded-xl
                        min-h-[220px]
                        flex
                        flex-col
                        items-center
                        justify-center
                        cursor-pointer
                        hover:bg-blue-50
                        hover:border-primary
                        transition
                      "
                    >

                      {
                        paymentFile ? (

                          <>

                            <FaFileUpload
                              className="
                                text-4xl
                                text-primary
                                mb-3
                              "
                            />

                            <p
                              className="
                                font-semibold
                                text-gray-700
                              "
                            >
                              {
                                paymentFile.name
                              }
                            </p>

                            <p
                              className="
                                text-xs
                                text-gray-400
                                mt-1
                              "
                            >
                              Klik untuk mengganti file
                            </p>

                          </>

                        ) : (

                          <>

                            <div
                              className="
                                w-12
                                h-12
                                rounded-xl
                                bg-gray-100
                                flex
                                items-center
                                justify-center
                                mb-3
                              "
                            >

                              <FaCamera
                                className="
                                  text-xl
                                  text-gray-500
                                "
                              />

                            </div>

                            <p
                              className="
                                font-semibold
                                text-gray-600
                              "
                            >
                              Foto bukti pembayaran
                            </p>

                            <p
                              className="
                                text-xs
                                text-gray-400
                                text-center
                                max-w-[250px]
                                mt-2
                              "
                            >
                              Upload foto atau dokumen
                              bukti pembayaran.
                            </p>

                          </>

                        )
                      }


                      <input
                        type="file"
                        accept="
                          image/*
                          ,.pdf
                        "
                        className="
                          hidden
                        "
                        onChange={
                          e =>
                            setPaymentFile(
                              e.target.files?.[0]
                            )
                        }
                      />

                    </label>

                    {/* BUKTI SERAH TERIMA KASIR - KHUSUS CASH */}
                    {paymentMethod === "CASH" && (
                      <div className="mt-4">
                        <label className="mb-2 block text-sm font-semibold text-gray-700">
                          Bukti Serah Terima Dari Kasir <span className="text-red-500">*</span>
                        </label>

                        <label
                          className="
                            border-2
                            border-dashed
                            border-orange-300
                            rounded-xl
                            min-h-[160px]
                            flex
                            flex-col
                            items-center
                            justify-center
                            cursor-pointer
                            hover:bg-orange-50
                            hover:border-orange-400
                            transition
                            p-4
                          "
                        >
                          {paymentKasirFile ? (
                            <>
                              <FaFileUpload className="text-3xl text-orange-500 mb-3" />
                              <p className="font-semibold text-gray-700 text-center break-all">
                                {paymentKasirFile.name}
                              </p>
                              <p className="text-xs text-gray-400 mt-1">
                                Klik untuk mengganti file
                              </p>
                            </>
                          ) : (
                            <>
                              <div className="w-11 h-11 rounded-xl bg-orange-50 flex items-center justify-center mb-3">
                                <FaCamera className="text-lg text-orange-500" />
                              </div>
                              <p className="font-semibold text-gray-600">
                                Upload bukti serah terima kasir
                              </p>
                              <p className="text-xs text-gray-400 text-center mt-2">
                                Upload foto atau dokumen bukti serah terima dari kasir.
                              </p>
                            </>
                          )}

                          <input
                            type="file"
                            accept="image/*,.pdf"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0] || null;
                              if (!file) {
                                setPaymentKasirFile(null);
                                return;
                              }

                              const allowedTypes = ["application/pdf", "image/jpeg", "image/png"];
                              const allowedExtensions = /\.(pdf|jpe?g|png)$/i;
                              if (!allowedTypes.includes(file.type) && !allowedExtensions.test(file.name)) {
                                swal.error("Format bukti serah terima kasir harus PDF, JPG, JPEG, atau PNG.");
                                e.target.value = "";
                                setPaymentKasirFile(null);
                                return;
                              }

                              if (file.size > 25 * 1024 * 1024) {
                                swal.error("Ukuran bukti serah terima kasir maksimal 25 MB.");
                                e.target.value = "";
                                setPaymentKasirFile(null);
                                return;
                              }

                              setPaymentKasirFile(file);
                            }}
                          />
                        </label>

                        <p className="text-xs text-gray-500 mt-2">
                          Format PDF, JPG, JPEG, atau PNG. Maksimal 25 MB.
                        </p>

                        {paymentKasirFile && (
                          <button
                            type="button"
                            className="mt-2 text-xs font-semibold text-red-600 hover:text-red-700"
                            onClick={() => setPaymentKasirFile(null)}
                          >
                            Hapus bukti serah terima kasir
                          </button>
                        )}
                      </div>
                    )}


                    {/* DESCRIPTION */}

                    <div
                      className="
                        mt-4
                      "
                    >

                      <label
                        className="
                          text-sm
                          text-gray-500
                          mb-2
                          block
                        "
                      >
                        Keterangan (opsional)
                      </label>

                      <textarea
                        className="
                          textarea
                          textarea-bordered
                          w-full
                          bg-white
                          rounded-xl
                          min-h-[110px]
                        "
                        placeholder="
                          Contoh: Pembayaran untuk faktur...
                        "
                        value={
                          description
                        }
                        onChange={
                          e =>
                            setDescription(
                              e.target.value
                            )
                        }
                      />

                    </div>

                  </div>

                </div>

              </div>


              {/* FOOTER */}

              <div
                className="
                  border-t
                  bg-gray-50
                  px-5
                  py-4
                  flex
                  justify-end
                  gap-3
                "
              >

                <button
                  type="button"
                  onClick={
                    closePayment
                  }
                  disabled={isSubmittingPayment}
                  className="
                    px-5
                    py-2.5
                    rounded-full
                    border
                    border-gray-300
                    bg-white
                    text-gray-600
                    text-sm
                    font-semibold
                    hover:bg-gray-100
                  "
                >
                  Batal
                </button>


                <button
                  type="button"
                  onClick={
                    handlePayment
                  }
                  disabled={isSubmittingPayment}
                  className="
                    px-6
                    py-2.5
                    rounded-full
                    bg-primary
                    text-white
                    text-sm
                    font-semibold
                    hover:opacity-90
                    shadow-md
                    inline-flex
                    items-center
                    gap-2
                    disabled:opacity-60
                    disabled:cursor-not-allowed
                  "
                >

                  {isSubmittingPayment ? (
                    <>
                      <FaSyncAlt className="animate-spin" />
                      Memproses Pembayaran...
                    </>
                  ) : (
                    <>
                      <FaMoneyBillWave />
                      {
                        paymentItems.length > 1
                          ? `Bayar ${paymentItems.length} Faktur`
                          : "Bayar Sekarang"
                      }
                    </>
                  )}

                </button>

              </div>

            </div>

          </div>

        )
      }


      {/* ================================================= */}
      {/* PARTIAL PAYMENT MODAL */}
      {/* ================================================= */}

      {
        showPartialPaymentModal && (

          <div
            className="
              fixed
              inset-0
              z-[500]
              bg-black/40
              backdrop-blur-sm
              flex
              items-center
              justify-center
              p-4
            "
            onClick={
              closePartialPayment
            }
          >

            <div
              className="
                bg-white
                rounded-2xl
                shadow-2xl
                w-full
                max-w-6xl
                max-h-[92vh]
                overflow-hidden
                flex
                flex-col
              "
              onClick={
                e =>
                  e.stopPropagation()
              }
            >

              {/* ================================================= */}
              {/* HEADER */}
              {/* ================================================= */}

              <div
                className="
                  bg-primary
                  px-6
                  py-4
                  text-white
                  flex
                  items-center
                  justify-between
                  shrink-0
                "
              >

                <div
                  className="
                    flex
                    items-center
                    gap-3
                  "
                >

                  <div
                    className="
                      w-11
                      h-11
                      rounded-xl
                      bg-white/15
                      flex
                      items-center
                      justify-center
                    "
                  >

                    <FaCreditCard />

                  </div>

                  <div>

                    <h3
                      className="
                        font-bold
                        text-lg
                      "
                    >
                      Partial Payment
                    </h3>

                    <p
                      className="
                        text-xs
                        text-blue-100
                      "
                    >
                      Pembayaran sebagian faktur
                    </p>

                  </div>

                </div>


                <button
                  type="button"
                  onClick={
                    closePartialPayment
                  }
                  className="
                    w-9
                    h-9
                    rounded-full
                    hover:bg-white/10
                    flex
                    items-center
                    justify-center
                  "
                >

                  <FaTimes />

                </button>

              </div>


              {/* ================================================= */}
              {/* BODY */}
              {/* ================================================= */}

              <div
                className="
                  p-5
                  overflow-y-auto
                  flex-1
                "
              >

                {/* ================================================= */}
                {/* ================================================= */}
                {/* CUSTOMER */}
                {/* ================================================= */}

                <div
                  className="
                    rounded-2xl
                    bg-indigo-50
                    border
                    border-indigo-100
                    p-5
                    mb-5
                  "
                >

                  <div
                    className="
                      flex
                      items-start
                      gap-3
                      mb-3
                    "
                  >

                    <div
                      className="
                        w-10
                        h-10
                        rounded-xl
                        bg-indigo-100
                        text-indigo-600
                        flex
                        items-center
                        justify-center
                        shrink-0
                      "
                    >
                      <FaBuilding />
                    </div>

                    <div>
                      <p
                        className="
                          text-sm
                          font-bold
                          text-indigo-900
                        "
                      >
                        Pilih Customer Terlebih Dahulu
                      </p>

                      <p
                        className="
                          text-xs
                          text-indigo-700
                          mt-1
                        "
                      >
                        Data faktur hanya akan ditampilkan setelah customer dipilih.
                      </p>
                    </div>

                  </div>

                  <Select
                    inputId="partial-payment-customer"
                    className="w-full"
                    classNamePrefix="select2"
                    options={partialCustomerOptions}
                    value={partialCustomerOptions.find(
                      (customer) => String(customer.value) === String(selectedCustomerId)
                    ) || null}
                    isClearable
                    isSearchable
                    isLoading={loading}
                    isDisabled={loading}
                    placeholder={loading ? "Memuat Data..." : "Pilih atau cari customer..."}
                    noOptionsMessage={() => "Data customer tidak ditemukan"}
                    loadingMessage={() => "Memuat Data..."}
                    menuPortalTarget={document.body}
                    styles={{
                      control: (base, state) => ({
                        ...base,
                        minHeight: 44,
                        borderRadius: 12,
                        borderColor: state.isFocused ? "#6366f1" : "#d1d5db",
                        boxShadow: state.isFocused ? "0 0 0 1px #6366f1" : "none",
                        "&:hover": { borderColor: "#6366f1" },
                      }),
                      menuPortal: (base) => ({ ...base, zIndex: 9999 }),
                      menu: (base) => ({ ...base, zIndex: 9999 }),
                    }}
                    getOptionLabel={(customer) => `${customer.nama_customer || customer.label || customer.value} - ${customer.jumlah_faktur || 0} faktur`}
                    getOptionValue={(customer) => String(customer.value)}
                    onChange={(selected) => {
                      const customerId = selected?.value ? String(selected.value) : "";
                      setSelectedCustomerId(customerId);
                      setPartialSelectedIds([]);
                      setPartialAllocation([]);
                      loadPartialInvoices(customerId);
                    }}
                  />

                  {
                    selectedCustomerId && (

                      <div
                        className="
                          mt-3
                          grid
                          grid-cols-1
                          sm:grid-cols-3
                          gap-3
                        "
                      >

                        {
                          (() => {

                            const customer =
                              partialCustomerOptions.find(
                                item =>
                                  String(
                                    item.customer_id
                                  ) ===
                                  String(
                                    selectedCustomerId
                                  )
                              );

                            if (!customer) {
                              return null;
                            }

                            return (
                              <>
                                <div
                                  className="
                                    rounded-xl
                                    bg-white
                                    border
                                    border-indigo-100
                                    px-4
                                    py-3
                                  "
                                >
                                  <p
                                    className="
                                      text-[11px]
                                      text-gray-500
                                    "
                                  >
                                    Customer
                                  </p>

                                  <p
                                    className="
                                      text-sm
                                      font-bold
                                      text-gray-700
                                      mt-0.5
                                    "
                                  >
                                    {
                                      customer.nama_customer
                                    }
                                  </p>
                                </div>

                                <div
                                  className="
                                    rounded-xl
                                    bg-white
                                    border
                                    border-indigo-100
                                    px-4
                                    py-3
                                  "
                                >
                                  <p
                                    className="
                                      text-[11px]
                                      text-gray-500
                                    "
                                  >
                                    Jumlah Faktur
                                  </p>

                                  <p
                                    className="
                                      text-sm
                                      font-bold
                                      text-primary
                                      mt-0.5
                                    "
                                  >
                                    {
                                      customer.jumlah_faktur
                                    }
                                    {" "}Faktur
                                  </p>
                                </div>

                                <div
                                  className="
                                    rounded-xl
                                    bg-white
                                    border
                                    border-indigo-100
                                    px-4
                                    py-3
                                  "
                                >
                                  <p
                                    className="
                                      text-[11px]
                                      text-gray-500
                                    "
                                  >
                                    Total Saldo Piutang
                                  </p>

                                  <p
                                    className="
                                      text-sm
                                      font-bold
                                      text-orange-600
                                      mt-0.5
                                    "
                                  >
                                    {
                                      formatRupiah(
                                        customer.total_saldo_piutang
                                      )
                                    }
                                  </p>
                                </div>
                              </>
                            );

                          })()
                        }

                      </div>

                    )
                  }

                </div>


                {/* NOMINAL + METHOD */}
                {/* ================================================= */}

                <div
                  className="
                    grid
                    grid-cols-1
                    lg:grid-cols-2
                    gap-5
                    mb-5
                  "
                >

                  {/* NOMINAL */}

                  <div
                    className="
                      rounded-2xl
                      bg-blue-50
                      border
                      border-blue-100
                      p-5
                    "
                  >

                    <label
                      className="
                        block
                        text-sm
                        font-semibold
                        text-gray-700
                        mb-2
                      "
                    >
                      Nominal Pembayaran
                    </label>

                    <div
                      className="
                        relative
                      "
                    >

                      <span
                        className="
                          absolute
                          left-4
                          top-1/2
                          -translate-y-1/2
                          text-gray-500
                          font-semibold
                        "
                      >
                        Rp
                      </span>

                      <input
                        type="text"
                        inputMode="numeric"
                        value={
                          formatInputNominal(
                            partialPaymentAmount
                          )
                        }
                        onChange={
                          e => {

                            const value =
                              e.target.value
                                .replace(
                                  /\D/g,
                                  ""
                                );

                            setPartialPaymentAmount(
                              value
                            );

                            setPartialAllocation(
                              []
                            );

                          }
                        }
                        placeholder="0"
                        className="
                          input
                          input-bordered
                          w-full
                          bg-white
                          rounded-xl
                          pl-12
                          text-lg
                          font-bold
                          text-primary
                        "
                      />

                    </div>

                    <p
                      className="
                        text-xs
                        text-gray-500
                        mt-2
                      "
                    >
                      Masukkan jumlah dana yang akan dibayarkan.
                    </p>

                  </div>


                  {/* METHOD */}

                  <div
                    className="
                      rounded-2xl
                      bg-gray-50
                      border
                      border-gray-100
                      p-5
                    "
                  >

                    <p
                      className="
                        text-sm
                        font-semibold
                        text-gray-700
                        mb-3
                      "
                    >
                      Metode Pemilihan Faktur
                    </p>


                    <div
                      className="
                        grid
                        grid-cols-1
                        sm:grid-cols-2
                        gap-3
                      "
                    >

                      {/* MANUAL */}

                      <button
                        type="button"
                        onClick={() => {

                          setPartialPaymentMethod(
                            "MANUAL"
                          );

                          setPartialAllocation(
                            []
                          );

                        }}
                        className={`
                          p-4
                          rounded-xl
                          border
                          text-left
                          transition
                          ${partialPaymentMethod ===
                            "MANUAL"
                            ? "border-primary bg-blue-50"
                            : "border-gray-200 bg-white"
                          }
                        `}
                      >

                        <div
                          className="
                            flex
                            items-center
                            justify-between
                            mb-2
                          "
                        >

                          <span
                            className="
                              font-bold
                              text-gray-700
                            "
                          >
                            Manual
                          </span>

                          {
                            partialPaymentMethod ===
                            "MANUAL" && (

                              <FaCheckCircle
                                className="
                                  text-primary
                                "
                              />

                            )
                          }

                        </div>

                        <p
                          className="
                            text-xs
                            text-gray-500
                          "
                        >
                          User memilih sendiri faktur yang akan dibayar.
                        </p>

                      </button>


                      {/* SYSTEM */}

                      <button
                        type="button"
                        onClick={() => {

                          setPartialPaymentMethod(
                            "SYSTEM"
                          );

                          setPartialSelectedIds(
                            []
                          );

                          setPartialAllocation(
                            []
                          );

                        }}
                        className={`
                          p-4
                          rounded-xl
                          border
                          text-left
                          transition
                          ${partialPaymentMethod ===
                            "SYSTEM"
                            ? "border-primary bg-blue-50"
                            : "border-gray-200 bg-white"
                          }
                        `}
                      >

                        <div
                          className="
                            flex
                            items-center
                            justify-between
                            mb-2
                          "
                        >

                          <span
                            className="
                              font-bold
                              text-gray-700
                            "
                          >
                            By Sistem
                          </span>

                          {
                            partialPaymentMethod ===
                            "SYSTEM" && (

                              <FaCheckCircle
                                className="
                                  text-primary
                                "
                              />

                            )
                          }

                        </div>

                        <p
                          className="
                            text-xs
                            text-gray-500
                          "
                        >
                          Sistem memilih faktur berdasarkan nominal terkecil.
                        </p>

                      </button>

                    </div>

                  </div>

                </div>


                {/* ================================================= */}
                {/* BUKTI PEMBAYARAN */}
                {/* ================================================= */}
                <div className="rounded-2xl bg-white border border-gray-200 p-5 mb-5">
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Bukti Pembayaran <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                    onChange={(e) => {
                      const file = e.target.files?.[0] || null;
                      if (!file) {
                        setPartialPaymentFile(null);
                        return;
                      }
                      const allowedTypes = ["application/pdf", "image/jpeg", "image/png"];
                      const allowedExtensions = /\.(pdf|jpe?g|png)$/i;
                      if (!allowedTypes.includes(file.type) && !allowedExtensions.test(file.name)) {
                        swal.error("Format bukti pembayaran harus PDF, JPG, JPEG, atau PNG.");
                        e.target.value = "";
                        setPartialPaymentFile(null);
                        return;
                      }
                      if (file.size > 25 * 1024 * 1024) {
                        swal.error("Ukuran bukti pembayaran maksimal 25 MB.");
                        e.target.value = "";
                        setPartialPaymentFile(null);
                        return;
                      }
                      setPartialPaymentFile(file);
                    }}
                    className="file-input file-input-bordered w-full bg-white rounded-xl"
                    required
                  />
                  <p className="text-xs text-gray-500 mt-2">Format PDF, JPG, JPEG, atau PNG. Maksimal 25 MB.</p>
                  {partialPaymentFile && (
                    <div className="mt-3 flex items-center gap-2 rounded-lg bg-green-50 border border-green-100 p-3 text-sm text-green-700">
                      <FaCheckCircle />
                      <span className="break-all">{partialPaymentFile.name}</span>
                      <button type="button" className="ml-auto text-red-600 hover:text-red-700" onClick={() => setPartialPaymentFile(null)} aria-label="Hapus bukti pembayaran">
                        <FaTimes />
                      </button>
                    </div>
                  )}
                </div>

                {/* METODE PEMBAYARAN PARTIAL PAYMENT */}
                <div className="rounded-2xl border border-indigo-100 bg-indigo-50/50 p-5 mb-5">
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    Metode Pembayaran <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={partialPaymentPaymentMethod}
                    onChange={(e) => {
                      setPartialPaymentPaymentMethod(e.target.value);
                      if (e.target.value !== "PEMBEBANAN_AFILIASI") {
                        setPartialNomorParkDokumenSAP("");
                      }
                      if (e.target.value !== "DIRECT_TRANSFER") {
                        setPartialNamaBankPembayaran("");
                      }
                    }}
                    className="select select-bordered w-full rounded-xl bg-white"
                    required
                  >
                    <option value="DIRECT_TRANSFER">Direct Transfer</option>
                    <option value="PEMBEBANAN_AFILIASI">Pembebanan Afiliasi</option>
                    <option value="SSP">Surat Setor Pajak (SSP)</option>
                    <option value="CASH">Cash</option>
                    <option value="GIRO">Giro</option>
                  </select>

                  {partialPaymentPaymentMethod === "DIRECT_TRANSFER" && (
                    <div className="mt-4">
                      <label className="mb-2 block text-sm font-semibold text-gray-700">
                        Nama Bank <span className="text-red-500">*</span>
                      </label>
                      <Select
                        options={bankOptions}
                        value={bankOptions.find((item) => String(item.value) === String(partialNamaBankPembayaran)) || null}
                        onChange={(selected) => setPartialNamaBankPembayaran(selected?.value || "")}
                        placeholder="Pilih bank"
                        styles={filterSelectStyles}
                        isClearable
                      />
                    </div>
                  )}

                  {partialPaymentPaymentMethod === "PEMBEBANAN_AFILIASI" && (
                    <div className="mt-4">
                      <label className="mb-2 block text-sm font-semibold text-gray-700">
                        Nomor Park Dokumen SAP <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={partialNomorParkDokumenSAP}
                        onChange={(e) => setPartialNomorParkDokumenSAP(e.target.value)}
                        placeholder="Masukkan Nomor Park Dokumen SAP"
                        className="input input-bordered w-full rounded-xl bg-white"
                        required
                      />
                    </div>
                  )}
                </div>

                {/* ================================================= */}
                {/* MANUAL */}
                {/* ================================================= */}

                {
                  selectedCustomerId &&
                  partialPaymentMethod ===
                  "MANUAL" && (

                    <div
                      className="
                        rounded-2xl
                        border
                        border-gray-200
                        overflow-hidden
                        mb-5
                      "
                    >

                      <div
                        className="
                          bg-gray-50
                          px-5
                          py-4
                          border-b
                          flex
                          items-center
                          justify-between
                        "
                      >

                        <div>

                          <h3
                            className="
                              font-bold
                              text-gray-700
                            "
                          >
                            Pilih Faktur
                          </h3>

                          <p
                            className="
                              text-xs
                              text-gray-500
                            "
                          >
                            Centang faktur yang ingin menerima pembayaran.
                          </p>

                        </div>

                        <span
                          className="
                            px-3
                            py-1
                            rounded-full
                            bg-blue-100
                            text-primary
                            text-xs
                            font-bold
                          "
                        >
                          {
                            partialSelectedIds.length
                          } dipilih
                        </span>

                      </div>


                      <div
                        className="
                          overflow-auto
                          max-h-[320px]
                        "
                      >

                        <table
                          className="
                            table
                            w-full
                          "
                        >

                          <thead>

                            <tr
                              className="
                                bg-gray-100
                                text-gray-600
                                text-xs
                              "
                            >

                              <th>
                                Pilih
                              </th>

                              <th>
                                No. Faktur
                              </th>

                              <th>
                                Customer
                              </th>

                              <th>
                                Due Date
                              </th>

                              <th>
                                Status
                              </th>

                              <th
                                className="
                                  text-right
                                "
                              >
                                Sisa Tagihan
                              </th>

                            </tr>

                          </thead>


                          <tbody>

                            {
                              !selectedCustomerId ? (

                                <tr>
                                  <td
                                    colSpan={6}
                                    className="
                                      py-12
                                      text-center
                                      text-gray-500
                                    "
                                  >
                                    <div
                                      className="
                                        flex
                                        flex-col
                                        items-center
                                        justify-center
                                        gap-2
                                      "
                                    >
                                      <FaBuilding
                                        className="
                                          text-3xl
                                          text-indigo-300
                                        "
                                      />

                                      <p
                                        className="
                                          text-sm
                                          font-semibold
                                          text-gray-600
                                        "
                                      >
                                        Silakan pilih customer terlebih dahulu
                                      </p>

                                      <p
                                        className="
                                          text-xs
                                          text-gray-400
                                        "
                                      >
                                        Data faktur customer akan muncul di sini.
                                      </p>
                                    </div>
                                  </td>
                                </tr>

                              ) : getPayableInvoices()
                                .map(
                                  item => (

                                    <tr
                                      key={
                                        item.id
                                      }
                                      className="
                                        hover:bg-blue-50
                                        border-b
                                      "
                                    >

                                      <td>

                                        <input
                                          type="checkbox"
                                          className="
                                            checkbox
                                            checkbox-sm
                                            checkbox-primary
                                          "
                                          checked={
                                            partialSelectedIds.includes(
                                              item.id
                                            )
                                          }
                                          onChange={() =>
                                            handlePartialSelectOne(
                                              item.id
                                            )
                                          }
                                        />

                                      </td>


                                      <td>

                                        <span
                                          className="
                                            font-semibold
                                            text-primary
                                          "
                                        >
                                          {
                                            item.no_faktur
                                          }
                                        </span>

                                      </td>


                                      <td>

                                        <div>

                                          <p
                                            className="
                                              font-medium
                                              text-gray-700
                                            "
                                          >
                                            {
                                              item.nama_customer
                                            }
                                          </p>

                                          <p
                                            className="
                                              text-xs
                                              text-gray-400
                                            "
                                          >
                                            {
                                              item.customer_id
                                            }
                                          </p>

                                        </div>

                                      </td>


                                      <td>

                                        {
                                          formatDate(
                                            item.due_date
                                          )
                                        }

                                      </td>


                                      <td>

                                        {
                                          renderStatus(
                                            item.status
                                          )
                                        }

                                      </td>


                                      <td
                                        className="
                                          text-right
                                          font-bold
                                        "
                                      >

                                        {
                                          formatRupiah(
                                            item.sisa_tagihan ??
                                            item.nominal_tagihan
                                          )
                                        }

                                      </td>

                                    </tr>

                                  )
                                )
                            }

                          </tbody>

                        </table>

                      </div>

                    </div>

                  )
                }


                {/* ================================================= */}
                {/* SYSTEM INFO */}
                {/* ================================================= */}

                {
                  selectedCustomerId &&
                  partialPaymentMethod ===
                  "SYSTEM" && (

                    <div
                      className="
                        rounded-2xl
                        bg-orange-50
                        border
                        border-orange-100
                        p-4
                        mb-5
                        flex
                        gap-3
                      "
                    >

                      <FaInfoCircle
                        className="
                          text-orange-500
                          mt-0.5
                        "
                      />

                      <div>

                        <p
                          className="
                            font-semibold
                            text-orange-800
                            text-sm
                          "
                        >
                          Alokasi Otomatis
                        </p>

                        <p
                          className="
                            text-xs
                            text-orange-700
                            mt-1
                          "
                        >
                          Sistem akan mengurutkan billing berdasarkan
                          sisa tagihan terbesar, kemudian membayar
                          billing tersebut terlebih dahulu. Sisa pembayaran
                          otomatis diteruskan ke billing terpilih berikutnya.
                        </p>

                      </div>

                    </div>

                  )
                }


                {/* ================================================= */}
                {/* GENERATE */}
                {/* ================================================= */}

                <div
                  className="
                    flex
                    justify-end
                    mb-5
                  "
                >

                  <button
                    type="button"
                    disabled={
                      !selectedCustomerId
                    }
                    onClick={
                      generatePartialAllocation
                    }
                    className="
                      inline-flex
                      items-center
                      gap-2
                      px-5
                      py-2.5
                      rounded-full
                      bg-primary
                      text-white
                      text-sm
                      font-semibold
                      hover:opacity-90
                      shadow-md
                      disabled:opacity-50
                      disabled:cursor-not-allowed
                    "
                  >

                    <FaCreditCard />

                    Tampilkan Alokasi Pembayaran

                  </button>

                </div>


                {/* ================================================= */}
                {/* ALLOCATION RESULT */}
                {/* ================================================= */}

                {
                  partialAllocation.length >
                  0 && (

                    <div
                      className="
                        rounded-2xl
                        border
                        border-gray-200
                        overflow-hidden
                      "
                    >

                      <div
                        className="
                          px-5
                          py-4
                          bg-green-50
                          border-b
                          border-green-100
                        "
                      >

                        <h3
                          className="
                            font-bold
                            text-green-800
                          "
                        >
                          Hasil Alokasi Pembayaran
                        </h3>

                        <p
                          className="
                            text-xs
                            text-green-700
                            mt-1
                          "
                        >
                          Periksa kembali alokasi sebelum diproses.
                        </p>

                      </div>


                      <div
                        className="
                          overflow-auto
                        "
                      >

                        <table
                          className="
                            table
                            w-full
                          "
                        >

                          <thead>

                            <tr
                              className="
                                bg-gray-100
                                text-gray-600
                                text-xs
                              "
                            >

                              <th>
                                No
                              </th>

                              <th>
                                No. Faktur
                              </th>

                              <th>
                                Customer
                              </th>

                              <th>
                                Sisa Sebelum
                              </th>

                              <th>
                                Dibayar
                              </th>

                              <th>
                                Sisa Setelah
                              </th>

                              <th>
                                Status
                              </th>

                            </tr>

                          </thead>


                          <tbody>

                            {
                              partialAllocation.map(
                                (
                                  item,
                                  index
                                ) => (

                                  <tr
                                    key={
                                      item.id
                                    }
                                    className="
                                      border-b
                                      hover:bg-gray-50
                                    "
                                  >

                                    <td>
                                      {
                                        index +
                                        1
                                      }
                                    </td>

                                    <td
                                      className="
                                        font-semibold
                                        text-primary
                                      "
                                    >
                                      {
                                        item.no_faktur
                                      }
                                    </td>

                                    <td>
                                      {
                                        item.nama_customer
                                      }
                                    </td>

                                    <td>
                                      {
                                        formatRupiah(
                                          item.sisa_tagihan ??
                                          item.nominal_tagihan
                                        )
                                      }
                                    </td>

                                    <td
                                      className="
                                        font-bold
                                        text-green-600
                                      "
                                    >
                                      {
                                        formatRupiah(
                                          item.nominal_pembayaran
                                        )
                                      }
                                    </td>

                                    <td
                                      className="
                                        font-semibold
                                        text-orange-500
                                      "
                                    >
                                      {
                                        formatRupiah(
                                          item.sisa_tagihan_setelah_bayar
                                        )
                                      }
                                    </td>

                                    <td>

                                      {
                                        item.status_pembayaran ===
                                          "LUNAS" ? (

                                          <span
                                            className="
                                              inline-flex
                                              items-center
                                              gap-1
                                              px-3
                                              py-1
                                              rounded-full
                                              bg-green-100
                                              text-green-700
                                              text-xs
                                              font-semibold
                                            "
                                          >

                                            <FaCheckCircle />

                                            Lunas

                                          </span>

                                        ) : (

                                          <span
                                            className="
                                              inline-flex
                                              items-center
                                              gap-1
                                              px-3
                                              py-1
                                              rounded-full
                                              bg-orange-100
                                              text-orange-700
                                              text-xs
                                              font-semibold
                                            "
                                          >

                                            <FaClock />

                                            Partial

                                          </span>

                                        )
                                      }

                                    </td>

                                  </tr>

                                )
                              )
                            }

                          </tbody>

                        </table>

                      </div>


                      {/* ALLOCATION SUMMARY */}

                      <div
                        className="
                          bg-gray-50
                          border-t
                          p-5
                          grid
                          grid-cols-1
                          md:grid-cols-3
                          gap-4
                        "
                      >

                        <div>

                          <p
                            className="
                              text-xs
                              text-gray-500
                            "
                          >
                            Total Dana
                          </p>

                          <p
                            className="
                              font-bold
                              text-lg
                            "
                          >
                            {
                              formatRupiah(
                                partialTotalDana
                              )
                            }
                          </p>

                        </div>


                        <div>

                          <p
                            className="
                              text-xs
                              text-gray-500
                            "
                          >
                            Total Dialokasikan
                          </p>

                          <p
                            className="
                              font-bold
                              text-lg
                              text-green-600
                            "
                          >
                            {
                              formatRupiah(
                                partialTotalAllocated
                              )
                            }
                          </p>

                        </div>


                        <div>

                          <p
                            className="
                              text-xs
                              text-gray-500
                            "
                          >
                            Total Sisa Tagihan
                          </p>

                          <p
                            className="
                              font-bold
                              text-lg
                              text-orange-500
                            "
                          >
                            {
                              formatRupiah(
                                partialRemainingTagihan
                              )
                            }
                          </p>

                        </div>

                      </div>

                    </div>

                  )
                }

              </div>


              {/* ================================================= */}
              {/* FOOTER */}
              {/* ================================================= */}

              <div
                className="
                  border-t
                  bg-gray-50
                  px-5
                  py-4
                  flex
                  justify-end
                  gap-3
                  shrink-0
                "
              >

                <button
                  type="button"
                  onClick={
                    closePartialPayment
                  }
                  className="
                    px-5
                    py-2.5
                    rounded-full
                    border
                    border-gray-300
                    bg-white
                    text-gray-600
                    text-sm
                    font-semibold
                    hover:bg-gray-100
                  "
                >
                  Batal
                </button>


                <button
                  type="button"
                  disabled={
                    isSubmittingPartialPayment ||
                    !selectedCustomerId ||
                    !partialAllocation.some((item) => Number(item?.nominal_pembayaran || 0) > 0) ||
                    !partialPaymentFile
                  }
                  onClick={
                    handlePartialPayment
                  }
                  className="
                    px-6
                    py-2.5
                    rounded-full
                    bg-primary
                    text-white
                    text-sm
                    font-semibold
                    hover:opacity-90
                    shadow-md
                    inline-flex
                    items-center
                    gap-2
                    disabled:opacity-50
                    disabled:cursor-not-allowed
                  "
                >

                  <FaCreditCard />

                  {isSubmittingPartialPayment ? "Menyimpan..." : "Proses Partial Payment"}

                </button>

              </div>

            </div>

          </div>

        )
      }

      {/* ================================================= */}
      {/* MODAL FAKTUR KEMBALI */}
      {/* ================================================= */}
      {showFakturKembaliModal && (
        <div
          className="fixed inset-0 z-[650] flex items-center justify-center bg-black/40 p-3 backdrop-blur-sm sm:p-5"
          onClick={closeFakturKembali}
        >
          <div
            className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className={`flex shrink-0 items-center justify-between gap-3 px-5 py-4 text-white ${modeVerifikasiFaktur
              ? aksiVerifikasiFaktur === "A" ? "bg-green-600" : aksiVerifikasiFaktur === "C" ? "bg-red-600" : "bg-indigo-600"
              : "bg-orange-600"
              }`}>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15">
                  {modeVerifikasiFaktur ? <FaCheckCircle /> : <FaUndoAlt />}
                </div>
                <div>
                  <h3 className="text-lg font-bold">{modeVerifikasiFaktur ? "Verifikasi Faktur" : "Faktur Kembali"}</h3>
                  <p className="text-xs text-white/80">{modeVerifikasiFaktur ? "Pilih keputusan verifikasi faktur" : "Masukkan alasan pengembalian faktur"}</p>
                </div>
              </div>
              <button type="button" onClick={closeFakturKembali} disabled={loadingFakturKembali} className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-white/10 disabled:opacity-50" title="Tutup">
                <FaTimes />
              </button>
            </div>

            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-5 sm:p-6">
              <div className={`rounded-xl border p-4 ${modeVerifikasiFaktur ? "border-indigo-100 bg-indigo-50" : "border-orange-100 bg-orange-50"}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className={`text-xs font-medium ${modeVerifikasiFaktur ? "text-indigo-700" : "text-orange-700"}`}>Detail faktur yang dipilih</p>
                  <p className={`text-sm font-bold ${modeVerifikasiFaktur ? "text-indigo-900" : "text-orange-900"}`}>{fakturKembaliList.length} faktur</p>
                </div>

                <div className="mt-3 max-h-56 space-y-2 overflow-y-auto pr-1">
                  {fakturKembaliList.map((item, index) => (
                    <div
                      key={item?.faktur_petugas_id || item?.id || `${item?.no_faktur || "faktur"}-${index}`}
                      className={`rounded-lg border bg-white p-3 ${modeVerifikasiFaktur ? "border-indigo-100" : "border-orange-100"}`}
                    >
                      <div className="flex items-start gap-3">
                        <span className={`flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full px-2 text-xs font-bold ${modeVerifikasiFaktur ? "bg-indigo-100 text-indigo-700" : "bg-orange-100 text-orange-700"}`}>
                          {index + 1}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-medium text-gray-500">No. Faktur</p>
                          <p className="break-all text-sm font-bold text-gray-900">{item?.no_faktur || "-"}</p>
                          <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                            <div className="min-w-0">
                              <p className="text-xs font-medium text-gray-500">No. Billing</p>
                              <p className="break-all text-sm font-semibold text-gray-800">{item?.no_billing || "-"}</p>
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-medium text-gray-500">Customer</p>
                              <p className="break-words text-sm text-gray-800">{item?.nama_customer || "-"}</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {fakturKembaliList.length > 1 && (
                  <p className={`mt-3 text-xs ${modeVerifikasiFaktur ? "text-indigo-700" : "text-orange-700"}`}>{modeVerifikasiFaktur ? "Keputusan ini akan diterapkan untuk semua faktur yang dipilih." : "Alasan ini akan diterapkan untuk semua faktur yang dipilih."}</p>
                )}
              </div>

              {modeVerifikasiFaktur && (
                <div>
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    Keputusan Verifikasi <span className="text-red-500">*</span>
                  </label>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => { setAksiVerifikasiFaktur("A"); setAlasanFakturKembali(""); }}
                      disabled={loadingFakturKembali}
                      className={`flex items-center gap-3 rounded-xl border p-4 text-left transition ${aksiVerifikasiFaktur === "A" ? "border-green-500 bg-green-50 ring-2 ring-green-100" : "border-gray-200 bg-white hover:border-green-300"
                        }`}
                    >
                      <FaCheckCircle className="text-xl text-green-600" />
                      <span>
                        <span className="block text-sm font-semibold text-green-800">Terima Faktur</span>
                        <span className="mt-1 block text-xs text-gray-500">Setujui faktur yang diajukan</span>
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setAksiVerifikasiFaktur("C")}
                      disabled={loadingFakturKembali}
                      className={`flex items-center gap-3 rounded-xl border p-4 text-left transition ${aksiVerifikasiFaktur === "C" ? "border-red-500 bg-red-50 ring-2 ring-red-100" : "border-gray-200 bg-white hover:border-red-300"
                        }`}
                    >
                      <FaTimesCircle className="text-xl text-red-600" />
                      <span>
                        <span className="block text-sm font-semibold text-red-800">Tolak Faktur</span>
                        <span className="mt-1 block text-xs text-gray-500">Tolak faktur yang diajukan</span>
                      </span>
                    </button>
                  </div>
                </div>
              )}

              {(!modeVerifikasiFaktur || aksiVerifikasiFaktur === "C") ? (
                <div>
                  <label htmlFor="alasan-faktur-kembali-bayar" className="mb-2 block text-sm font-semibold text-gray-700">
                    {modeVerifikasiFaktur ? "Alasan Penolakan Faktur" : "Alasan Faktur Kembali"} <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    id="alasan-faktur-kembali-bayar"
                    rows={4}
                    value={alasanFakturKembali}
                    onChange={(e) => setAlasanFakturKembali(e.target.value)}
                    placeholder={modeVerifikasiFaktur ? "Tuliskan alasan penolakan faktur..." : "Tuliskan alasan faktur dikembalikan..."}
                    disabled={loadingFakturKembali}
                    minLength={10}
                    className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm text-gray-700 outline-none transition placeholder:text-gray-400 focus:border-orange-500 focus:ring-2 focus:ring-orange-100 disabled:bg-gray-100"
                  />
                  <p className="mt-1 text-xs text-gray-500">Minimal 10 karakter ({alasanFakturKembali.trim().length}/10)</p>
                </div>
              ) : modeVerifikasiFaktur && aksiVerifikasiFaktur === "A" ? (
                <div className="rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-700">
                  Faktur yang diterima tidak memerlukan alasan verifikasi.
                </div>
              ) : null}
            </div>

            <div className="flex shrink-0 flex-col-reverse gap-2 border-t bg-gray-50 px-5 py-4 sm:flex-row sm:justify-end">
              <button type="button" onClick={closeFakturKembali} disabled={loadingFakturKembali} className="rounded-full border border-gray-300 bg-white px-5 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-100 disabled:opacity-50">
                Batal
              </button>
              <button
                type="button"
                onClick={handleInsertFakturKembali}
                disabled={
                  loadingFakturKembali ||
                  (modeVerifikasiFaktur && !aksiVerifikasiFaktur) ||
                  ((!modeVerifikasiFaktur || aksiVerifikasiFaktur === "C") && alasanFakturKembali.trim().length < 10)
                }
                className={`inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-white shadow-sm disabled:cursor-not-allowed disabled:bg-gray-300 ${modeVerifikasiFaktur
                  ? aksiVerifikasiFaktur === "A" ? "bg-green-600 hover:bg-green-700" : aksiVerifikasiFaktur === "C" ? "bg-red-600 hover:bg-red-700" : "bg-indigo-600"
                  : "bg-orange-600 hover:bg-orange-700"
                  }`}
              >
                {loadingFakturKembali ? <><span className="loading loading-spinner loading-xs" /> Memproses...</> : modeVerifikasiFaktur ? aksiVerifikasiFaktur === "A" ? <><FaCheckCircle /> Submit Terima Faktur</> : aksiVerifikasiFaktur === "C" ? <><FaTimesCircle /> Submit Tolak Faktur</> : "Pilih Keputusan" : <><FaUndoAlt /> Submit Faktur Kembali</>}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================= */}
      {/* MODAL HISTORY PENUGASAN */}
      {/* ================================================= */}
      {showHistoryPenugasanModal && (
        <div
          className="fixed inset-0 z-[640] flex items-center justify-center bg-black/40 p-3 backdrop-blur-sm sm:p-5"
          onClick={closeHistoryPenugasan}
        >
          <div
            className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex shrink-0 items-center justify-between gap-3 bg-primary px-5 py-4 text-white sm:px-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15"><FaClipboardList /></div>
                <div>
                  <h3 className="text-lg font-bold">History Penugasan</h3>
                  <p className="text-xs text-blue-100">{selectedHistoryFaktur?.no_billing || selectedHistoryFaktur?.no_faktur || "Detail riwayat penugasan"}</p>
                </div>
              </div>
              <button type="button" onClick={closeHistoryPenugasan} disabled={loadingHistoryPenugasan} className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-white/10 disabled:opacity-50"><FaTimes /></button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5 sm:p-6">
              {loadingHistoryPenugasan ? (
                <div className="flex min-h-[220px] flex-col items-center justify-center text-sm text-gray-500">
                  <span className="loading loading-spinner loading-lg text-primary" />
                  <span className="mt-3">Memuat history penugasan...</span>
                </div>
              ) : historyPenugasanData.length === 0 ? (
                <div className="flex min-h-[180px] flex-col items-center justify-center rounded-xl border border-dashed border-gray-300 bg-slate-50 px-4 text-center">
                  <FaInfoCircle className="mb-2 text-2xl text-gray-300" />
                  <p className="text-sm font-semibold text-gray-600">Belum Ada History</p>
                </div>
              ) : (
                <ul className="steps steps-vertical w-full">
                  {historyPenugasanData.map((history, index) => {
                    const namaPetugas = firstValue(
                      history,
                      "nama",
                      "nama_petugas",
                      "petugas",
                      "nama_user",
                      "user_name",
                      "nip"
                    ) || "-";
                    const assignedAt = firstValue(
                      history,
                      "assigned_at",
                      "tanggal_penugasan",
                      "tanggal",
                      "created_at",
                      "updated_at"
                    );
                    const isActive = String(firstValue(
                      history,
                      "is_active",
                      "aktif",
                      "status_aktif"
                    ) || "").toUpperCase() === "Y";

                    return (
                      <li
                        key={history?.id || history?.penugasan_id || `${namaPetugas}-${assignedAt || index}`}
                        className={`step ${isActive ? "step-primary" : ""} !grid !w-full !grid-cols-[2rem_minmax(0,1fr)] !items-start !gap-3 !text-left`}
                        data-content={isActive ? "✓" : ''}
                      >
                        <div className="w-full pb-6 text-left">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">
                                Petugas Penagihan
                              </p>
                              <p className="mt-1 break-words text-sm font-bold text-gray-800">
                                {namaPetugas || "-"}
                              </p>
                            </div>
                            <span className={`badge badge-sm ${isActive ? "badge-success" : "badge-ghost"}`}>
                              {isActive ? "Aktif" : "Tidak Aktif"}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-gray-500">
                            Tanggal Penugasan
                          </p>
                          <p className="mt-1 break-words text-sm text-gray-700">
                            {assignedAt || "-"}
                          </p>

                          <div className="mt-3 rounded-lg border border-orange-200 bg-orange-50 p-3">
                            <p className="text-[11px] font-semibold uppercase tracking-wide text-orange-700">
                              Alasan Pengembalian
                            </p>
                            <p className="mt-1 whitespace-pre-wrap break-words text-sm text-gray-700">
                              {firstValue(history, "alasan") || "-"}
                            </p>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="flex shrink-0 justify-end border-t bg-gray-50 px-5 py-4">
              <button type="button" onClick={closeHistoryPenugasan} disabled={loadingHistoryPenugasan} className="rounded-full border border-gray-300 bg-white px-5 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-100 disabled:opacity-50">Tutup</button>
            </div>
          </div>
        </div>
      )}

      {showRiwayatPenerimaanLain && (
        <div className="fixed inset-0 z-[500] bg-black/40 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setShowRiwayatPenerimaanLain(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl max-h-[90vh] flex flex-col overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="bg-primary px-6 py-4 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center"><FaMoneyBillWave /></div>
                <div><h3 className="font-bold text-lg">Riwayat Penerimaan Lain</h3><p className="text-xs text-blue-100">Data diambil dari API saat modal dibuka</p></div>
              </div>
              <button type="button" onClick={() => setShowRiwayatPenerimaanLain(false)} className="w-9 h-9 rounded-full hover:bg-white/10 flex items-center justify-center"><FaTimes /></button>
            </div>
            <div className="p-5 border-b border-gray-100">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <input
                    type="text"
                    value={keywordPenerimaanLain}
                    onChange={(e) => setKeywordPenerimaanLain(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") handleSearchPenerimaanLain(); }}
                    placeholder="Cari penerimaan lain..."
                    className="input input-bordered w-full rounded-xl bg-white pl-10"
                  />
                  <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                </div>
                <button type="button" onClick={handleSearchPenerimaanLain} disabled={loadingRiwayatPenerimaanLain} className="btn btn-primary rounded-xl">
                  <FaSearch /> Cari
                </button>
              </div>
            </div>
            <div className="p-5 flex-1 min-h-0 overflow-y-auto overflow-x-hidden">
              {loadingRiwayatPenerimaanLain ? (
                <div className="py-12 text-center text-gray-500"><span className="loading loading-spinner loading-md mr-2"></span>Memuat riwayat penerimaan lain...</div>
              ) : riwayatPenerimaanLain.length === 0 ? (
                <div className="py-12 text-center text-gray-500">Belum ada data Penerimaan Lain.</div>
              ) : (
                <div className="overflow-x-auto border border-gray-200 rounded-xl">
                  <table className="table table-zebra w-full text-sm">
                    <thead><tr className="bg-gray-50 text-gray-700"><th>No</th><th>Document Number</th><th>Tanggal Pembayaran</th><th>Metode</th><th>Keterangan</th><th className="text-right">Nominal</th><th className="text-right">Sisa Penerimaan</th><th className="text-center">Lampiran</th><th className="text-center">Aksi</th></tr></thead>
                    <tbody>{riwayatPenerimaanLain.map((item, index) => (
                      <React.Fragment key={item?.penerimaan_lain_id ?? item?.id ?? item?.pembayaran_id ?? index}>
                        <tr>
                          <td>{index + 1}</td>
                          <td className="whitespace-nowrap">{item?.document_number ?? "-"}</td>
                          <td className="whitespace-nowrap">{formatDate(item?.tanggal_pembayaran ?? item?.tanggal_bayar ?? item?.created_at)}</td>
                          <td>{item?.metode_pembayaran ?? item?.metode ?? "-"}</td>
                          <td className="min-w-[180px]">{item?.keterangan ?? "-"}</td>
                          <td className="text-right font-semibold whitespace-nowrap">{formatRupiah(item?.nominal_bayar ?? item?.nominal_pembayaran ?? item?.nominal ?? 0)}</td>
                          <td className="text-right font-semibold whitespace-nowrap text-blue-700">{formatRupiah(item?.sisa_penerimaan ?? 0)}</td>
                          <td className="text-center whitespace-nowrap">
                            {getPenerimaanFileUrl(item?.files) ? (
                              <button
                                type="button"
                                onClick={() => window.open(getPenerimaanFileUrl(item?.files), "_blank", "noopener,noreferrer")}
                                className="btn btn-sm btn-outline btn-primary rounded-lg flex-nowrap"
                                title="Buka lampiran di tab baru"
                              >
                                <FaFileUpload /> Lihat
                              </button>
                            ) : (
                              <span className="text-gray-400">-</span>
                            )}
                          </td>
                          <td className="text-center whitespace-nowrap">
                            <div className="flex items-center justify-center gap-2">
                              <button
                                type="button"
                                onClick={() => toggleRiwayatAlokasi(item)}
                                className="btn btn-sm btn-ghost border border-gray-200 rounded-lg"
                                title="Lihat riwayat alokasi"
                                disabled={Boolean(loadingRiwayatAlokasi[String(item?.penerimaan_lain_id ?? item?.id ?? item?.pembayaran_id)])}
                              >
                                {loadingRiwayatAlokasi[String(item?.penerimaan_lain_id ?? item?.id ?? item?.pembayaran_id)] ? (
                                  <span className="loading loading-spinner loading-xs" />
                                ) : expandedRiwayatAlokasi[String(item?.penerimaan_lain_id ?? item?.id ?? item?.pembayaran_id)] ? <FaChevronUp /> : <FaChevronDown />}
                              </button>
                              {loginAccess?.role_id !== '06' && (
                                <button type="button" onClick={() => openModalAlokasiPenerimaanLain(item)} className="btn btn-sm btn-primary rounded-lg">
                                  Alokasi Penerimaan
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                        {expandedRiwayatAlokasi[String(item?.penerimaan_lain_id ?? item?.id ?? item?.pembayaran_id)] && (
                          <tr className="bg-blue-50/60">
                            <td colSpan={9} className="p-4">
                              <div className="border border-blue-100 bg-white rounded-xl p-4">
                                <p className="text-sm font-semibold text-gray-700 mb-3">Riwayat Alokasi Penerimaan</p>
                                {loadingRiwayatAlokasi[String(item?.penerimaan_lain_id ?? item?.id ?? item?.pembayaran_id)] ? (
                                  <div className="text-sm text-gray-500 py-3"><span className="loading loading-spinner loading-xs mr-2" />Memuat riwayat alokasi...</div>
                                ) : !(dataRiwayatAlokasi[String(item?.penerimaan_lain_id ?? item?.id ?? item?.pembayaran_id)] || []).length ? (
                                  <p className="text-sm text-gray-500 py-3">Belum ada riwayat alokasi untuk penerimaan ini.</p>
                                ) : (
                                  <div className="overflow-x-auto">
                                    <table className="table table-sm table-zebra w-full">
                                      <thead className="bg-gray-50"><tr><th>No</th><th>No. Billing</th><th>No. Faktur</th><th>Customer</th><th>Cabang</th><th className="text-right">Total Invoice</th><th className="text-right">Collection Belum Verifikasi</th><th className="text-right">Collection Tidak Terverifikasi</th><th className="text-right">Collection Terverifikasi</th><th className="text-right">Saldo Piutang</th></tr></thead>
                                      <tbody>
                                        {dataRiwayatAlokasi[String(item?.penerimaan_lain_id ?? item?.id ?? item?.pembayaran_id)].map((alokasi, alokasiIndex) => (
                                          <tr key={alokasi?.piutang_id ?? alokasi?.id ?? alokasiIndex}>
                                            <td>{alokasiIndex + 1}</td>
                                            <td className="whitespace-nowrap">{alokasi?.no_billing ?? "-"}</td>
                                            <td className="whitespace-nowrap">{alokasi?.no_faktur ?? "-"}</td>
                                            <td>{alokasi?.nama_customer ?? alokasi?.customer ?? "-"}</td>
                                            <td>{alokasi?.nama_cabang ?? alokasi?.cabang ?? "-"}</td>
                                            <td className="text-right whitespace-nowrap">{formatRupiah(alokasi?.nominal_tagihan ?? 0)}</td>
                                            <td className="text-right whitespace-nowrap">{formatRupiah(alokasi?.collections_menunggu_verifikasi ?? 0)}</td>
                                            <td className="text-right whitespace-nowrap">{formatRupiah(alokasi?.collections_tidak_terverifikasi ?? 0)}</td>
                                            <td className="text-right whitespace-nowrap">{formatRupiah(alokasi?.collections_terverifikasi ?? 0)}</td>
                                            <td className="text-right whitespace-nowrap">{formatRupiah(alokasi?.saldo_piutang ?? 0)}</td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                )}
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    ))}</tbody>
                  </table>
                </div>
              )}
            </div>
            <div className="px-5 py-4 border-t border-gray-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3 text-sm text-gray-600">
                <span>
                  {totalDataPenerimaanLain === 0 ? "0 data" : `Menampilkan ${(currentPagePenerimaanLain - 1) * perPagePenerimaanLain + 1}-${Math.min(currentPagePenerimaanLain * perPagePenerimaanLain, totalDataPenerimaanLain)} dari ${totalDataPenerimaanLain} data`}
                </span>
                <label className="flex items-center gap-2">
                  <span>Baris</span>
                  <select value={perPagePenerimaanLain} onChange={handlePerPagePenerimaanLain} className="select select-bordered select-sm bg-white rounded-lg">
                    <option value={10}>10</option>
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                    <option value={100}>100</option>
                  </select>
                </label>
              </div>
              <div className="flex items-center justify-end gap-4">
                {totalHalamanPenerimaanLain > 0 && (
                  <ReactPaginate
                    breakLabel="..."
                    previousLabel="←"
                    nextLabel="→"
                    pageCount={totalHalamanPenerimaanLain}
                    onPageChange={handlePageChangePenerimaanLain}
                    forcePage={Math.max(0, currentPagePenerimaanLain - 1)}
                    renderOnZeroPageCount={null}
                    className="flex items-center gap-2"
                    activeClassName="!bg-primary !text-white !border-primary"
                    pageClassName="min-w-8 h-8 flex items-center justify-center rounded-lg border border-gray-200 text-sm"
                    previousClassName="min-w-8 h-8 flex items-center justify-center rounded-lg border border-gray-200"
                    nextClassName="min-w-8 h-8 flex items-center justify-center rounded-lg border border-gray-200"
                    breakClassName="px-1"
                    disabledClassName="opacity-40 pointer-events-none"
                  />
                )}
                <button type="button" onClick={() => setShowRiwayatPenerimaanLain(false)} className="btn btn-ghost rounded-xl">Tutup</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showModalAlokasiPenerimaanLain && (
        <div className="fixed inset-0 z-[600] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4" onClick={closeModalAlokasiPenerimaanLain}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="bg-primary px-6 py-4 text-white flex items-center justify-between shrink-0">
              <div>
                <h3 className="font-bold text-lg">Alokasi Penerimaan</h3>
                <p className="text-xs text-blue-100">{stepAlokasiPenerimaan === 1 ? "Langkah 1 dari 2 · Pilih customer" : "Langkah 2 dari 2 · Pilih billing tujuan alokasi"}</p>
              </div>
              <button type="button" onClick={closeModalAlokasiPenerimaanLain} disabled={isSubmittingAlokasiPenerimaanLain} className="w-9 h-9 rounded-full hover:bg-white/10 flex items-center justify-center disabled:opacity-50"><FaTimes /></button>
            </div>
            <div className="p-6 space-y-5 flex-1 min-h-0 overflow-y-auto overflow-x-hidden">
              <div className="rounded-xl bg-gray-50 border border-gray-200 p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-gray-500">Nominal Penerimaan</p>
                  <p className="font-semibold text-gray-800">{formatRupiah(selectedPenerimaanAlokasi?.nominal_bayar ?? selectedPenerimaanAlokasi?.nominal_pembayaran ?? selectedPenerimaanAlokasi?.nominal ?? 0)}</p>
                  <p className="text-gray-500 mt-2">Sisa Penerimaan untuk Alokasi</p>
                  <p className="font-semibold text-blue-700">{formatRupiah(selectedPenerimaanAlokasi?.sisa_penerimaan ?? 0)}</p>
                </div>
                <div><p className="text-gray-500">Cabang</p><p className="font-semibold text-gray-800">{cabangOptions.find((item) => String(item.value) === String(cabangAlokasiPenerimaan))?.label || "Belum dipilih"}</p><p className="text-gray-500 mt-2">Customer dipilih</p><p className="font-semibold text-gray-800">{customerAlokasiPenerimaan.length} customer</p></div>
              </div>

              {stepAlokasiPenerimaan === 1 ? (
                <div>
                  <div className="mb-4">
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Cabang <span className="text-red-500">*</span></label>
                    <Select
                      options={cabangOptions}
                      value={cabangOptions.find((option) => String(option.value) === String(cabangAlokasiPenerimaan)) || null}
                      onChange={(option) => loadCustomerAlokasiPenerimaan(option?.value ?? null)}
                      placeholder="Pilih satu cabang..."
                      noOptionsMessage={() => "Cabang tidak tersedia"}
                      isClearable
                      isDisabled={isSubmittingAlokasiPenerimaanLain || loadingCustomerAlokasi}
                      classNamePrefix="alokasi-cabang"
                      styles={{ ...filterSelectStyles, menu: (base) => ({ ...base, zIndex: 700 }) }}
                    />
                    <p className="text-xs text-gray-500 mt-2">Alokasi penerimaan hanya dapat menggunakan satu cabang.</p>
                  </div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Customer <span className="text-red-500">*</span></label>
                  <Select
                    isMulti
                    options={customerOptionsAlokasi}
                    value={customerAlokasiPenerimaan}
                    onChange={(value) => setCustomerAlokasiPenerimaan(value || [])}
                    placeholder={!cabangAlokasiPenerimaan ? "Pilih cabang terlebih dahulu" : loadingCustomerAlokasi ? "Memuat Data..." : "Pilih satu atau beberapa customer..."}
                    noOptionsMessage={() => !cabangAlokasiPenerimaan ? "Pilih cabang terlebih dahulu" : "Customer tidak tersedia untuk cabang ini"}
                    closeMenuOnSelect={false}
                    isDisabled={!cabangAlokasiPenerimaan || loadingCustomerAlokasi || isSubmittingAlokasiPenerimaanLain}
                    classNamePrefix="alokasi-customer"
                    styles={{ ...filterSelectStyles, menu: (base) => ({ ...base, zIndex: 700 }) }}
                  />
                  {loadingCustomerAlokasi && <p className="text-xs text-blue-600 mt-2">Memuat customer berdasarkan cabang...</p>}
                  <p className="text-xs text-gray-500 mt-2">Pilih beberapa customer dari cabang yang sama. Billing akan difilter berdasarkan cabang dan customer terpilih.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Customer terpilih</label>
                    <div className="flex flex-wrap gap-2">
                      {customerAlokasiPenerimaan.map((customer) => <span key={String(customer.value)} className="px-3 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-100 text-xs font-medium">{customer.label}</span>)}
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Pilih Billing <span className="text-red-500">*</span>
                    </label>
                    <div className="relative mb-3">
                      <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                      <input
                        type="text"
                        value={searchBillingAlokasi}
                        onChange={(e) => setSearchBillingAlokasi(e.target.value)}
                        placeholder="Cari nomor billing..."
                        disabled={isSubmittingAlokasiPenerimaanLain || loadingBillingAlokasi}
                        className="input input-bordered w-full rounded-xl bg-white pl-10"
                      />
                    </div>
                    <div className="overflow-x-auto rounded-xl border border-gray-200">
                      <table className="table table-sm w-full">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="w-12 text-center">Pilih</th>
                            <th>No. Billing</th>
                            <th>Customer</th>
                            <th className="text-right">Saldo Piutang</th>
                            <th className="text-right">Alokasi</th>
                            <th className="text-right">Sisa Piutang</th>
                          </tr>
                        </thead>
                        <tbody>
                          {billingOptionsAlokasi
                            .filter((item) =>
                              String(item?.no_billing || item?.value || "")
                                .toLowerCase()
                                .includes(searchBillingAlokasi.trim().toLowerCase())
                            )
                            .map((item) => {
                              const billingKey = String(
                                item.no_billing || item.value
                              );
                              const isChecked = selectedBillingAlokasi.some(
                                (selected) =>
                                  String(selected.no_billing || selected.value) === billingKey
                              );
                              const perhitungan = getPerhitunganAlokasiPenerimaan();
                              const detailAlokasi = perhitungan.hasil.find(
                                (selected) =>
                                  String(selected.no_billing || selected.value) === billingKey
                              );
                              const isDisabled =
                                isSubmittingAlokasiPenerimaanLain ||
                                loadingBillingAlokasi;

                              return (
                                <tr
                                  key={billingKey}
                                  className={isChecked ? "bg-blue-50" : "hover:bg-blue-50"}
                                >
                                  <td className="text-center">
                                    <input
                                      type="checkbox"
                                      className="checkbox checkbox-primary checkbox-sm"
                                      checked={isChecked}
                                      disabled={isDisabled}
                                      onChange={(e) => {
                                        setSelectedBillingAlokasi((prev) => {
                                          if (e.target.checked) {
                                            // Default nominal mengambil sisa penerimaan yang tersedia,
                                            // tetapi tidak boleh melebihi saldo piutang billing.
                                            const perhitunganSaatIni =
                                              getPerhitunganAlokasiPenerimaan();
                                            const sisaPenerimaanTersedia = Math.max(
                                              0,
                                              perhitunganSaatIni.sisaPenerimaan
                                            );
                                            const saldoPiutang = Number(
                                              item?.saldo_piutang || 0
                                            );

                                            return [
                                              ...prev,
                                              {
                                                ...item,
                                                nominal_alokasi: Math.min(
                                                  saldoPiutang,
                                                  sisaPenerimaanTersedia
                                                ),
                                              },
                                            ];
                                          }

                                          return prev.filter(
                                            (selected) =>
                                              String(selected.no_billing || selected.value) !== billingKey
                                          );
                                        });
                                      }}
                                    />
                                  </td>
                                  <td className="font-semibold text-gray-800">
                                    {item.no_billing}
                                  </td>
                                  <td className="text-gray-600">
                                    {item.nama_customer || "-"}
                                  </td>
                                  <td className="text-right font-medium">
                                    {formatRupiah(item.saldo_piutang)}
                                  </td>
                                  <td className="text-right">
                                    {isChecked ? (
                                      <div className="relative ml-auto w-40">
                                        <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs text-gray-500">Rp</span>
                                        <input
                                          type="text"
                                          inputMode="numeric"
                                          value={formatInputNominal(detailAlokasi?.nominal_alokasi ?? 0)}
                                          disabled={isSubmittingAlokasiPenerimaanLain}
                                          onChange={(e) => {
                                            const nominal = parseNominal(e.target.value);
                                            const perhitunganSaatIni =
                                              getPerhitunganAlokasiPenerimaan();
                                            const nominalSaatIni = Number(
                                              detailAlokasi?.nominal_alokasi || 0
                                            );
                                            const sisaPenerimaanUntukBilling = Math.max(
                                              0,
                                              perhitunganSaatIni.nominalPenerimaan -
                                              (perhitunganSaatIni.totalAlokasi - nominalSaatIni)
                                            );
                                            const batasNominal = Math.min(
                                              Number(item?.saldo_piutang || 0),
                                              sisaPenerimaanUntukBilling
                                            );

                                            if (nominal > batasNominal) {
                                              swal.error(
                                                nominal > Number(item?.saldo_piutang || 0)
                                                  ? "Nominal alokasi tidak boleh melebihi saldo piutang billing."
                                                  : `Nominal alokasi tidak boleh melebihi sisa penerimaan sebesar ${formatRupiah(sisaPenerimaanUntukBilling)}.`
                                              );
                                              return;
                                            }

                                            setSelectedBillingAlokasi((prev) =>
                                              prev.map((selected) =>
                                                String(selected.no_billing || selected.value) === billingKey
                                                  ? { ...selected, nominal_alokasi: nominal }
                                                  : selected
                                              )
                                            );
                                          }}
                                          className="input input-bordered input-sm w-full rounded-lg pl-8 text-right font-semibold text-blue-700"
                                        />
                                      </div>
                                    ) : (
                                      <span className="text-gray-400">-</span>
                                    )}
                                  </td>
                                  <td className="text-right font-semibold text-orange-600">
                                    {formatRupiah(
                                      detailAlokasi?.sisa_piutang ?? item.saldo_piutang
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                          {billingOptionsAlokasi.filter((item) =>
                            String(item?.no_billing || item?.value || "")
                              .toLowerCase()
                              .includes(searchBillingAlokasi.trim().toLowerCase())
                          ).length === 0 && (
                              <tr>
                                <td colSpan={6} className="py-8 text-center text-sm text-gray-500">
                                  {loadingBillingAlokasi ? "Memuat billing..." : "Billing tidak ditemukan."}
                                </td>
                              </tr>
                            )}
                        </tbody>
                      </table>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500">
                      <span>
                        {selectedBillingAlokasi.length} billing dipilih dari {billingOptionsAlokasi.length} billing
                      </span>
                      <span>
                        Total alokasi: {formatRupiah(getPerhitunganAlokasiPenerimaan().totalAlokasi)}
                      </span>
                    </div>
                    {loadingBillingAlokasi && <p className="text-xs text-blue-600 mt-2">Memuat billing sesuai customer...</p>}
                    <p className="text-xs text-gray-500 mt-2">Billing difilter sesuai cabang serta customer yang dipilih.</p>
                  </div>
                  {selectedBillingAlokasi.length > 0 && (() => {
                    const perhitungan = getPerhitunganAlokasiPenerimaan();
                    const exhausted = perhitungan.sisaPenerimaan <= 0;

                    return (
                      <div className="rounded-xl border border-blue-100 bg-blue-50 p-3 text-sm space-y-2">
                        <div className="flex justify-between gap-3">
                          <span className="text-gray-600">Jumlah billing dipilih</span>
                          <strong className="text-gray-900">
                            {selectedBillingAlokasi.length}
                          </strong>
                        </div>
                        <div className="flex justify-between gap-3">
                          <span className="text-gray-600">Total penerimaan tersedia</span>
                          <strong className="text-gray-900">
                            {formatRupiah(perhitungan.nominalPenerimaan)}
                          </strong>
                        </div>
                        <div className="flex justify-between gap-3">
                          <span className="text-gray-600">Total alokasi</span>
                          <strong className="text-blue-700">
                            {formatRupiah(perhitungan.totalAlokasi)}
                          </strong>
                        </div>
                        <div className="border-t border-blue-200 pt-2 flex justify-between gap-3">
                          <span className="font-semibold text-gray-700">Sisa penerimaan</span>
                          <strong className={`text-base ${exhausted ? "text-red-600" : "text-green-700"
                            }`}>
                            {formatRupiah(perhitungan.sisaPenerimaan)}
                          </strong>
                        </div>
                        {perhitungan.sisaPenerimaan < 0 ? (
                          <p className="text-xs text-red-600 font-semibold">
                            Total nominal alokasi melebihi sisa penerimaan. Silakan sesuaikan nominal per billing.
                          </p>
                        ) : exhausted ? (
                          <p className="text-xs text-amber-600 font-semibold">
                            Seluruh sisa penerimaan sudah dialokasikan.
                          </p>
                        ) : null}
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>
            <div className="border-t bg-gray-50 px-6 py-4 flex flex-wrap justify-between gap-3 shrink-0">
              <div>{stepAlokasiPenerimaan === 2 && <button type="button" onClick={() => setStepAlokasiPenerimaan(1)} disabled={isSubmittingAlokasiPenerimaanLain} className="btn btn-ghost rounded-xl">Kembali</button>}</div>
              <div className="flex gap-3">
                <button type="button" onClick={closeModalAlokasiPenerimaanLain} disabled={isSubmittingAlokasiPenerimaanLain} className="btn btn-ghost rounded-xl">Batal</button>
                {stepAlokasiPenerimaan === 1 ? (
                  <button type="button" onClick={loadBillingAlokasiPenerimaan} disabled={!cabangAlokasiPenerimaan || !customerAlokasiPenerimaan.length || loadingCustomerAlokasi || loadingBillingAlokasi} className="btn btn-primary rounded-xl">{loadingBillingAlokasi ? <><span className="loading loading-spinner loading-sm" /> Memuat...</> : <>Next <FaChevronRight /></>}</button>
                ) : (
                  <button type="button" onClick={handleSubmitAlokasiPenerimaanLain} disabled={isSubmittingAlokasiPenerimaanLain || loadingBillingAlokasi || !selectedBillingAlokasi.length || getPerhitunganAlokasiPenerimaan().totalAlokasi <= 0} className="btn btn-primary rounded-xl">{isSubmittingAlokasiPenerimaanLain ? <><span className="loading loading-spinner loading-sm" /> Memproses...</> : <><FaCheckCircle /> Submit Alokasi</>}</button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {showPenerimaanLainModal && (
        <div
          className="fixed inset-0 z-[500] bg-black/40 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={closePenerimaanLain}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-primary px-6 py-4 text-white flex items-center justify-between rounded-t-2xl">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
                  <FaMoneyBillWave />
                </div>
                <div>
                  <h3 className="font-bold text-lg">Penerimaan Lain</h3>
                  <p className="text-xs text-blue-100">Catat penerimaan tanpa customer dan nomor billing</p>
                </div>
              </div>
              <button type="button" onClick={closePenerimaanLain} disabled={isSubmittingPenerimaan} className="w-9 h-9 rounded-full hover:bg-white/10 flex items-center justify-center disabled:opacity-50">
                <FaTimes />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Document Number <span className="text-red-500">*</span></label>
                <input
                  type="text"
                  value={penerimaanDocumentNumber}
                  onChange={(e) => setPenerimaanDocumentNumber(e.target.value)}
                  placeholder="Masukkan document number"
                  required
                  className="input input-bordered w-full bg-white rounded-xl"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Nominal Penerimaan <span className="text-red-500">*</span></label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 font-semibold">Rp</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={penerimaanNominal}
                    onChange={(e) => setPenerimaanNominal(formatInputNominal(e.target.value))}
                    placeholder="0"
                    className="input input-bordered w-full bg-white rounded-xl pl-12"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Tanggal Pembayaran <span className="text-red-500">*</span></label>
                <input type="date" value={penerimaanTanggal} onChange={(e) => setPenerimaanTanggal(e.target.value)} className="input input-bordered w-full bg-white rounded-xl" />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Metode Pembayaran <span className="text-red-500">*</span></label>
                <select
                  value={penerimaanMetode}
                  onChange={(e) => {
                    const value = e.target.value;
                    setPenerimaanMetode(value);
                    if (value !== "DIRECT_TRANSFER") {
                      setPenerimaanNamaBank("");
                    }
                  }}
                  className="select select-bordered w-full bg-white rounded-xl"
                >
                  <option value="DIRECT_TRANSFER">Direct Transfer</option>
                  <option value="SSP">Surat Setor Pajak (SSP)</option>
                  {/* <option value="CASH">Cash</option> */}
                </select>
              </div>

              {penerimaanMetode === "DIRECT_TRANSFER" && (
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Nama Bank <span className="text-red-500">*</span>
                  </label>
                  <Select
                    options={bankOptions}
                    value={bankOptions.find((item) => String(item.value) === String(penerimaanNamaBank)) || null}
                    onChange={(selected) => setPenerimaanNamaBank(selected?.value || "")}
                    placeholder="Pilih bank"
                    styles={filterSelectStyles}
                    isClearable
                  />
                </div>
              )}

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Bukti Penerimaan <span className="text-red-500">*</span></label>
                <label className="border-2 border-dashed border-gray-300 rounded-xl min-h-[150px] p-5 flex flex-col items-center justify-center cursor-pointer hover:bg-blue-50 hover:border-primary transition">
                  {penerimaanBukti ? (
                    <>
                      <FaFileUpload className="text-3xl text-primary mb-2" />
                      <p className="font-semibold text-gray-700 text-center break-all">{penerimaanBukti.name}</p>
                      <p className="text-xs text-gray-400 mt-1">Klik untuk mengganti file</p>
                    </>
                  ) : (
                    <>
                      <FaCamera className="text-3xl text-gray-400 mb-2" />
                      <p className="font-semibold text-gray-600">Upload bukti penerimaan</p>
                      <p className="text-xs text-gray-400 mt-1">Foto atau dokumen PDF</p>
                    </>
                  )}
                  <input type="file" accept="image/*,.pdf" className="hidden" onChange={(e) => setPenerimaanBukti(e.target.files?.[0] || null)} />
                </label>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Keterangan (opsional)</label>
                <textarea value={penerimaanKeterangan} onChange={(e) => setPenerimaanKeterangan(e.target.value)} placeholder="Keterangan penerimaan..." className="textarea textarea-bordered w-full bg-white rounded-xl min-h-[90px]" />
              </div>
            </div>

            <div className="border-t bg-gray-50 px-6 py-4 flex justify-end gap-3 rounded-b-2xl">
              <button type="button" onClick={closePenerimaanLain} disabled={isSubmittingPenerimaan} className="px-5 py-2.5 rounded-full border border-gray-300 bg-white text-gray-600 text-sm font-semibold hover:bg-gray-100 disabled:opacity-50">Batal</button>
              <button type="button" onClick={handleSubmitPenerimaanLain} disabled={isSubmittingPenerimaan} className="px-6 py-2.5 rounded-full bg-primary text-white text-sm font-semibold hover:opacity-90 shadow-md inline-flex items-center gap-2 disabled:opacity-50">
                <FaCheckCircle /> {isSubmittingPenerimaan ? "Menyimpan..." : "Simpan Penerimaan"}
              </button>
            </div>
          </div>
        </div>
      )}


      {/* =================================================== */}
      {/* MODAL BIAYA LAIN */}
      {/* =================================================== */}
      {showBiayaLainModal && (
        <div
          className="fixed inset-0 z-[510] bg-black/40 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={closeBiayaLain}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-primary px-6 py-4 text-white flex items-center justify-between rounded-t-2xl">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
                  <FaFileInvoiceDollar />
                </div>
                <div>
                  <h3 className="font-bold text-lg">Biaya Lain</h3>
                  <p className="text-xs text-blue-100">Input biaya berdasarkan customer dan billing</p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeBiayaLain}
                disabled={isSubmittingBiayaLain}
                className="w-9 h-9 rounded-full hover:bg-white/10 flex items-center justify-center disabled:opacity-50"
              >
                <FaTimes />
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Nomor Dokumen SAP <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={biayaNomorDokumenSAP}
                  onChange={(e) => setBiayaNomorDokumenSAP(e.target.value)}
                  placeholder="Masukkan Nomor Dokumen SAP"
                  className="input input-bordered w-full bg-white rounded-xl"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Nominal Biaya <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 font-semibold">Rp</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={biayaNominal}
                    onChange={(e) => setBiayaNominal(formatInputNominal(e.target.value))}
                    placeholder="0"
                    className="input input-bordered w-full bg-white rounded-xl pl-12"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Cabang <span className="text-red-500">*</span>
                </label>
                <Select
                  options={cabangOptions}
                  value={cabangOptions.find((item) => String(item.value) === String(biayaCabang)) || null}
                  onChange={(selected) => loadCustomerBiayaLain(selected?.value || null)}
                  placeholder="Pilih Cabang"
                  isClearable
                  isDisabled={isSubmittingBiayaLain}
                  styles={filterSelectStyles}
                  noOptionsMessage={() => "Cabang tidak ditemukan"}
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Customer <span className="text-red-500">*</span>
                </label>
                <Select
                  options={biayaCustomerOptions}
                  value={biayaCustomer}
                  onChange={loadBillingBiayaLain}
                  placeholder={!biayaCabang ? "Pilih cabang terlebih dahulu" : loadingBiayaCustomer ? "Memuat Data..." : "Pilih Customer"}
                  isDisabled={!biayaCabang || loadingBiayaCustomer || isSubmittingBiayaLain}
                  isLoading={loadingBiayaCustomer}
                  isClearable
                  styles={filterSelectStyles}
                  noOptionsMessage={() => "Customer tidak ditemukan"}
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Billing <span className="text-red-500">*</span>
                </label>
                <Select
                  options={biayaBillingOptions}
                  value={biayaBilling}
                  onChange={setBiayaBilling}
                  placeholder={!biayaCustomer ? "Pilih customer terlebih dahulu" : loadingBiayaBilling ? "Memuat billing..." : "Pilih Billing"}
                  isDisabled={!biayaCustomer || loadingBiayaBilling || isSubmittingBiayaLain}
                  isLoading={loadingBiayaBilling}
                  isClearable
                  styles={filterSelectStyles}
                  noOptionsMessage={() => "Billing tidak ditemukan untuk customer ini"}
                />
              </div>

              {biayaBilling && (
                <div className="rounded-xl border border-blue-100 bg-blue-50 p-3 space-y-2">
                  <div className="flex justify-between gap-3 text-sm">
                    <span className="text-gray-600">Customer</span>
                    <strong className="text-gray-800 text-right">{biayaCustomer?.nama_customer || "-"}</strong>
                  </div>
                  <div className="flex justify-between gap-3 text-sm">
                    <span className="text-gray-600">Billing</span>
                    <strong className="text-gray-800 text-right">{biayaBilling.no_billing}</strong>
                  </div>
                  <div className="flex justify-between gap-3 text-sm border-t border-blue-200 pt-2">
                    <span className="text-gray-600">Saldo Piutang</span>
                    <strong className="text-blue-700">{formatRupiah(biayaBilling.saldo_piutang)}</strong>
                  </div>
                </div>
              )}
            </div>

            <div className="border-t bg-gray-50 px-6 py-4 flex justify-end gap-3 rounded-b-2xl">
              <button
                type="button"
                onClick={closeBiayaLain}
                disabled={isSubmittingBiayaLain}
                className="px-5 py-2.5 rounded-full border border-gray-300 bg-white text-gray-600 text-sm font-semibold hover:bg-gray-100 disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSubmitBiayaLain}
                disabled={isSubmittingBiayaLain || loadingBiayaCustomer || loadingBiayaBilling}
                className="px-6 py-2.5 rounded-full bg-primary text-white text-sm font-semibold hover:opacity-90 shadow-md inline-flex items-center gap-2 disabled:opacity-50"
              >
                <FaCheckCircle />
                {isSubmittingBiayaLain ? "Menyimpan..." : "Simpan Biaya Lain"}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>

  );

};


export default TableBayarFaktur;