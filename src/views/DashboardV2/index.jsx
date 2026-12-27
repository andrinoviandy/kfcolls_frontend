import React, { useEffect, useMemo, useState } from 'react';
import storeSchema from 'global/store';
import { decodeData } from 'global/helper/jwt';
import { getCookies } from 'global/helper/cookie';
import TaskAktif from './TaskAktif';
import Select, { components as selectComponents } from 'react-select';

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LabelList,
  LineChart,
  Line,
  ComposedChart,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

import {
  FaFilter,
  FaSyncAlt,
  FaMoneyBillWave,
  FaFileInvoiceDollar,
  FaClock,
  FaExclamationTriangle,
  FaChartBar,
  FaBuilding,
  FaHospital,
  FaBox,
  FaBoxOpen,
  FaUsers,
  FaCheckCircle,
  FaArrowUp,
  FaArrowDown,
  FaCalendarAlt,
  FaChartLine,
  FaChartPie,
  FaWarehouse,
  FaClipboardList,
  FaFolderOpen,
} from 'react-icons/fa';


/* =========================================================
   AGING LABELS
========================================================= */

/* =========================================================
   AGING
========================================================= */

const agingLabels = [
  '0 - 30 Hari',
  '31 - 45 Hari',
  '46 - 60 Hari',
  '61 - 90 Hari',
  '91 - 180 Hari',
  '181 - 360 Hari',
  '> 360 Hari',
];


/* =========================================================
   HELPER
========================================================= */

const formatNumber = (value) => {

  return new Intl.NumberFormat('id-ID', {
    maximumFractionDigits: 0,
  }).format(value || 0);

};


const formatRupiah = (value) => {

  return `Rp ${formatNumber(value)}`;

};


const formatShortRupiah = (value) => {
  const numericValue = Number(value) || 0;

  const formatDecimal = (number) =>
    new Intl.NumberFormat('id-ID', {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    }).format(number);

  if (numericValue >= 1000000000000) {
    return `Rp ${formatDecimal(numericValue / 1000000000000)} T`;
  }

  if (numericValue >= 1000000000) {
    return `Rp ${formatDecimal(numericValue / 1000000000)} M`;
  }

  if (numericValue >= 1000000) {
    return `Rp ${formatDecimal(numericValue / 1000000)} JT`;
  }

  if (numericValue >= 1000) {
    return `Rp ${formatDecimal(numericValue / 1000)} Rb`;
  }

  return `Rp ${formatNumber(numericValue)}`;
};

// Membuat keterangan perubahan KPI dibandingkan bulan sebelumnya.
const formatComparisonDelta = (difference, percentage, unit = 'currency') => {
  if (difference === undefined || difference === null) {
    return 'Belum ada data pembanding';
  }

  const numericDifference = Number(difference) || 0;
  const arrow =
    numericDifference > 0 ? '▲' :
      numericDifference < 0 ? '▼' : '●';

  const differenceText = unit === 'currency'
    ? formatShortRupiah(Math.abs(numericDifference))
    : `${formatNumber(Math.abs(numericDifference))} ${unit}`;

  const percentageText =
    percentage === undefined || percentage === null
      ? 'persentase belum tersedia'
      : `${Math.abs(Number(percentage)).toFixed(2)}%`;

  return `${arrow} ${differenceText} | ${percentageText} dari bulan lalu`;
};


const getTodayDateString = () => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// Default periode: tanggal 1 bulan berjalan sampai tanggal hari ini.
const getOneMonthAgoDateString = () => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}-01`;
};

const formatDate = (date) => {
  if (!date) return '-';

  // Date input biasanya string YYYY-MM-DD, tetapi API dapat mengirim
  // Date object atau ISO datetime. Normalisasi sebelum memformat.
  let dateString = '';
  if (date instanceof Date) {
    if (Number.isNaN(date.getTime())) return '-';
    dateString = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  } else if (typeof date === 'string') {
    dateString = date.trim().slice(0, 10);
  } else {
    return '-';
  }

  const parts = dateString.split('-');
  if (parts.length !== 3 || parts.some((part) => !part)) return '-';
  const [year, month, day] = parts;
  return `${day}/${month}/${year}`;
};


const getAgingCategory = (aging) => {

  if (aging <= 30) {
    return '0 - 30 Hari';
  }

  if (aging <= 45) {
    return '31 - 45 Hari';
  }

  if (aging <= 60) {
    return '46 - 60 Hari';
  }

  if (aging <= 90) {
    return '61 - 90 Hari';
  }

  if (aging <= 180) {
    return '91 - 180 Hari';
  }

  if (aging <= 360) {
    return '181 - 360 Hari';
  }

  return '> 360 Hari';

};


/* =========================================================
   COLORS
========================================================= */

const chartColors = [
  '#2563eb',
  '#1d4ed8',
  '#3b82f6',
  '#60a5fa',
  '#fb923c',
  '#f97316',
  '#ea580c',
];


/* =========================================================
   DATA GRAFIK TREND

   Nilai mengikuti contoh pada desain/gambar yang diberikan.
   Satuan nominal = Rp juta.
========================================================= */




/* =========================================================
   COMPONENT
========================================================= */


/* =========================================================
   KPI CARD DASHBOARD PIUTANG - 2 BARIS
========================================================= */

const PiutangGaugeCard = ({
  title,
  value,
  delta,
  achievement,
  target = 100,
  color = '#3b82f6',
  targetLabel,
  icon,
  iconBg = 'bg-blue-50',
  iconColor = 'text-blue-600',
  valueColor = 'text-slate-800',
}) => {
  const numericAchievement = Number(achievement) || 0;
  const gaugePercent = Math.min(100, Math.max(0, numericAchievement));
  const gaugeAngle = gaugePercent * 1.8;
  const targetValue = Number(target) || 0;
  const isAboveTarget = targetValue > 0 && numericAchievement >= targetValue;

  return (
    <div className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg">
      <div
        className="absolute left-0 right-0 top-0 h-1"
        style={{ background: `linear-gradient(90deg, ${color}, ${color}88)` }}
      />
      <div className="absolute -right-10 -top-10 h-28 w-28 rounded-full opacity-60" style={{ background: `${color}10` }} />

      <div className="relative flex items-center justify-between border-b border-slate-100 px-4 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl ${iconBg} ${iconColor} shadow-sm`}>
            {icon}
          </div>
          <div className="min-w-0">
            <div className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-slate-700">
              {title}
            </div>
            <div className="mt-0.5 text-[9px] font-medium text-slate-400">
              {targetLabel || `% Ach ${title}`}
            </div>
          </div>
        </div>

        <div className={`rounded-full px-2 py-1 text-[9px] font-bold ${isAboveTarget ? 'bg-white/15 text-white ring-1 ring-white/20 shadow-inner' : 'bg-slate-100 text-slate-500'}`}>
          {isAboveTarget ? 'On Target' : `Target ${target}%`}
        </div>
      </div>

      <div className="relative px-4 pt-3">
        <div className="flex items-end justify-between gap-2">
          <div>
            <div className={`text-[25px] font-extrabold leading-none tracking-tight ${valueColor}`}>
              {value}
            </div>
            {delta && (
              <div className="mt-2 text-[9px] font-semibold text-slate-500">
                {delta}
              </div>
            )}
          </div>
          <div className="rounded-lg bg-slate-50 px-2 py-1.5 text-right">
            <div className="text-[8px] font-semibold uppercase tracking-wide text-slate-400">Achievement</div>
            <div className="text-sm font-extrabold" style={{ color }}>
              {numericAchievement.toFixed(1)}%
            </div>
          </div>
        </div>

        <div className="mt-2 text-center text-[9px] font-semibold text-slate-400">
          {targetLabel || `% Ach ${title}`}
        </div>

        <div className="relative mt-1 flex justify-center">
          <div className="relative h-[82px] w-[164px] overflow-hidden">
            <div
              className="absolute left-0 top-0 h-[164px] w-[164px] rounded-full"
              style={{
                background: `conic-gradient(from 270deg, ${color} 0deg, ${color} ${gaugeAngle}deg, #e8edf3 ${gaugeAngle}deg, #e8edf3 180deg, transparent 180deg)`,
              }}
            />
            <div className="absolute left-[19px] top-[19px] h-[126px] w-[126px] rounded-full bg-white" />

            <div
              className="absolute bottom-0 left-1/2 h-[59px] w-[3px] origin-bottom rounded-full bg-slate-700 shadow-sm"
              style={{
                transform: `translateX(-50%) rotate(${Math.max(-90, Math.min(90, gaugeAngle - 90))}deg)`,
              }}
            />
            <div className="absolute bottom-[-4px] left-1/2 h-3.5 w-3.5 -translate-x-1/2 rounded-full border-2 border-white bg-slate-700 shadow-md" />

            <div className="absolute bottom-0 left-1 text-[8px] font-bold text-slate-400">0%</div>
            <div className="absolute bottom-0 right-1 text-[8px] font-bold text-slate-400">100%</div>
          </div>
        </div>

      </div>
    </div>
  );
};

const PiutangKpiSimpleCard = ({
  title,
  value,
  delta,
  footer,
  icon,
  iconBg = 'bg-blue-50',
  iconColor = 'text-blue-600',
  valueColor = 'text-slate-800',
  accentColor = '#3b82f6',
}) => {
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-blue-100 bg-white p-3.5 pt-4 shadow-[0_3px_14px_rgba(15,55,105,0.07)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md">
      <div
        className="absolute left-0 right-0 top-0 h-1"
        style={{ background: `linear-gradient(90deg, ${accentColor}, ${accentColor}88)` }}
      />
      <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-slate-50" />

      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold tracking-wide text-slate-500">
            {title}
          </p>

          <div className={`mt-1.5 text-xl xl:text-2xl font-extrabold tracking-tight ${valueColor}`}>
            {value}
          </div>

          {delta && (
            <div className="mt-3 text-[10px] font-semibold text-slate-500">
              {delta}
            </div>
          )}

          {footer && (
            <div className="mt-1 text-[9px] text-slate-400">
              {footer}
            </div>
          )}
        </div>

        {icon && (
          <div className={`flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl ${iconBg} ${iconColor} transition-transform duration-300 group-hover:scale-105`}>
            {icon}
          </div>
        )}
      </div>
    </div>
  );
};


const DashboardCardLoading = ({ loading }) => (
  loading ? (
    <div className="absolute inset-0 z-40 flex flex-col items-center justify-center rounded-2xl bg-white/85 backdrop-blur-[1px]">
      <span className="h-7 w-7 animate-spin rounded-full border-[3px] border-blue-100 border-t-blue-600" />
      <span className="mt-2 text-xs font-bold text-slate-600">Memuat Data...</span>
    </div>
  ) : null
);

const unwrapDashboardResponse = (response) => {
  if (Array.isArray(response?.data)) return response.data;
  const data = response?.data;
  if (Array.isArray(data?.list_data)) return data.list_data;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.rows)) return data.rows;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(response?.list_data)) return response.list_data;
  return [];
};

// Normalisasi respons endpoint dashboard agregat.
// Mendukung response array langsung maupun wrapper { data: { list_data } }.
const getDashboardRows = (response) => {
  const body = response?.data?.data ?? response?.data ?? response;
  if (Array.isArray(body)) return body;
  if (Array.isArray(body?.list_data)) return body.list_data;
  if (Array.isArray(body?.data)) return body.data;
  if (Array.isArray(body?.rows)) return body.rows;
  if (Array.isArray(body?.items)) return body.items;
  return [];
};

const getDashboardNumber = (row, keys, fallback = 0) => {
  for (const key of keys) {
    if (row?.[key] !== undefined && row?.[key] !== null && row?.[key] !== '') {
      const value = Number(row[key]);
      return Number.isFinite(value) ? value : fallback;
    }
  }
  return fallback;
};

const normalizePiutangDashboardItem = (item, index) => ({
  ...item,
  id: item?.id ?? item?.billing_no ?? item?.billingNo ?? item?.no_invoice ?? index,
  tanggal: item?.tanggal ?? item?.document_date ?? item?.posting_date ?? item?.tanggal_dokumen ?? '',
  jatuhTempo: item?.jatuhTempo ?? item?.jatuh_tempo_calc ?? item?.jatuh_tempo ?? item?.due_date ?? '',
  statusJTO: item?.status_jto ?? item?.status_piutang_calc ?? item?.status_piutang ?? '',
  cabang: item?.nama_cabang ?? item?.name_cabang ?? item?.desc_s_office ?? item?.ur_ref ?? item?.cabang ?? item?.sales_office ?? item?.kode_cabang ?? item?.cabang_id ?? '',
  principal: item?.nama_principle ?? item?.name_principle ?? item?.principal_name ?? item?.principal ?? item?.principle ?? item?.principal_id ?? '',
  channel: item?.channel ?? item?.customer_group ?? item?.desc_cust_grp4 ?? '',
  customer: item?.customer ?? item?.name_bill_to ?? item?.nama_customer ?? item?.name ?? '',
  produk: item?.produk ?? item?.namaProduk ?? item?.text_material ?? item?.nama_produk ?? item?.material_desc ?? '',
  sales: Number(item?.sales ?? item?.total_penjualan ?? item?.totalPenjualan ?? 0),
  // Field sumber dari getDetailPiutangDashboard.
  totalPiutang: Number(item?.total_piutang ?? item?.totalPiutang ?? item?.piutang ?? 0),
  totalCollections: Number(item?.total_collections ?? item?.total_collection ?? item?.totalCollections ?? item?.totalCollection ?? item?.collection ?? item?.pembayaran ?? 0),
  piutang: Number(item?.total_piutang ?? item?.totalPiutang ?? item?.piutang ?? item?.outstanding ?? 0),
  collection: Number(item?.total_collections ?? item?.total_collection ?? item?.totalCollections ?? item?.totalCollection ?? item?.collection ?? item?.pembayaran ?? 0),
  // Saldo outstanding dihitung konsisten: total_piutang - total_collections.
  outstanding: Number(item?.total_piutang ?? item?.totalPiutang ?? item?.piutang ?? 0) - Number(item?.total_collections ?? item?.total_collection ?? item?.totalCollections ?? item?.totalCollection ?? item?.collection ?? item?.pembayaran ?? 0),
  invoice: Number(item?.invoice ?? item?.jumlah_invoice ?? item?.jumlahInvoice ?? 1),
  aging: Number(item?.aging ?? item?.aging_hari ?? item?.umur_piutang ?? 0),
});

const getDashboardPayload = (filter = {}) => ({
  // Seluruh filter dashboard dikirim ke backend.
  cabang: filter.cabang || [],
  principal: filter.principal || [],
  principal_id: filter.principal || [],
  channel: filter.channel || [],
  customer: filter.customer || [],
  produk: filter.produk || [],
  // Periode default selalu ikut dikirim ke API sejak dashboard pertama kali dimuat.
  // Nilai tetap mengikuti pilihan tanggal pengguna jika tanggal diubah.
  tanggal_mulai: filter.tanggalMulai || getOneMonthAgoDateString(),
  tanggal_akhir: filter.tanggalAkhir || getTodayDateString(),
});

// Khusus grafik Trend, rentang tanggal juga dikirim dengan nama parameter
// Document Date. Filter lainnya tetap ikut dikirim melalui payload utama.
const getTrendDocumentDatePayload = (filter = {}) => {
  const payload = getDashboardPayload(filter);

  return {
    ...payload,
    document_date_start: payload.tanggal_mulai,
    document_date_end: payload.tanggal_akhir,
  };
};

// Payload khusus Detail Piutang: pastikan kedua parameter periode selalu ikut
// dikirim, baik untuk tabel berpaginasi maupun data chart.
const getDetailPiutangPayload = (filter) => ({
  ...getDashboardPayload(filter),
  tanggal_mulai: filter?.tanggalMulai || getOneMonthAgoDateString(),
  tanggal_akhir: filter?.tanggalAkhir || getTodayDateString(),
});


const DashboardFilterOption = (props) => (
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

const DashboardFilterMultiValue = () => null;

const DashboardFilterValueContainer = ({ children, ...props }) => {
  const count = props.getValue().length;
  return (
    <selectComponents.ValueContainer {...props}>
      {count > 0 ? `${count} dipilih` : children[0]}
      {children[1]}
    </selectComponents.ValueContainer>
  );
};

const dashboardFilterSelectComponents = {
  Option: DashboardFilterOption,
  MultiValue: DashboardFilterMultiValue,
  ValueContainer: DashboardFilterValueContainer,
};

const dashboardFilterSelectStyles = {
  control: (base, state) => ({
    ...base,
    minHeight: 40,
    borderRadius: 12,
    borderColor: state.isFocused ? "#60a5fa" : "#e5e7eb",
    boxShadow: "none",
    fontSize: "0.875rem",
    ":hover": { borderColor: "#60a5fa" },
  }),
  valueContainer: (base) => ({ ...base, padding: "0 10px" }),
  indicatorsContainer: (base) => ({ ...base, height: 40 }),
  menu: (base) => ({ ...base, zIndex: 50 }),
};

const mapRefOptions = (items = [], labelKeys = [], valueKeys = []) =>
  items.map((item) => ({
    label: labelKeys.map((key) => item?.[key]).find((value) => value !== undefined && value !== null && value !== "") ?? "",
    value: valueKeys.map((key) => item?.[key]).find((value) => value !== undefined && value !== null && value !== "") ?? "",
  })).filter((item) => item.label !== "" && item.value !== "");

const Dashboard = () => {
  const [loginAccess, setLoginAccess] = useState();

  // Ambil data login dari cookie accountAccess, mengikuti pola BayarFaktur.
  useEffect(() => {
    const get = async () => {
      try {
        const decoded = await decodeData(getCookies("accountAccess"));
        setLoginAccess(decoded);
      } catch (error) {
        console.error("GAGAL MEMBACA ACCOUNT ACCESS DASHBOARD:", error);
        setLoginAccess(undefined);
      }
    };

    get();
  }, []);

  /* =======================================================
     FILTER STATE
  ======================================================= */

  const defaultFilter = {
    cabang: [],
    principal: [],
    channel: [],
    customer: [],
    produk: [],
    tanggalMulai: getOneMonthAgoDateString(),
    tanggalAkhir: getTodayDateString(),
  };


  const [filter, setFilter] =
    useState(defaultFilter);


  const [appliedFilter, setAppliedFilter] =
    useState(defaultFilter);

  /* =======================================================
     PERFORMANCE & COLLECTION CHART DIMENSION
  ======================================================= */

  const [performanceDimension, setPerformanceDimension] = useState('cabang');
  const [collectionDimension, setCollectionDimension] = useState('customer');

  // State tiap API dipisah agar mudah ditelusuri saat debugging.
  const [cardLoading, setCardLoading] = useState({
    card1: true,
    trend: true,
    trendPencairan: true,
    piutangCabang: true,
    salesSummary: true,
    summaryFallback: true,
    analisis: true,
    performaProduk: true,
    detailChart: true,
    performaDimension: true,
    outstandingChannel: true,
    collectionDimension: true,
    topPiutangPrincipal: true,
    saldoJatuhTempo: true,
    agingPiutang: true,
  });
  const updateCardLoading = (key, loading) => {
    setCardLoading((prev) => (
      prev[key] === loading ? prev : { ...prev, [key]: loading }
    ));
  };
  const [summaryApiData, setSummaryApiData] = useState(null);
  const [dashboardCard1ApiData, setDashboardCard1ApiData] = useState(null);
  const [dashboardPiutangByCabangApiData, setDashboardPiutangByCabangApiData] = useState(null);
  const [trendApiData, setTrendApiData] = useState(null);
  const [trendPencairanApiData, setTrendPencairanApiData] = useState(null);
  const [salesOpenInvoiceApiData, setSalesOpenInvoiceApiData] = useState(null);
  const [analisisApiData, setAnalisisApiData] = useState(null);
  const [performaProdukApiData, setPerformaProdukApiData] = useState(null);
  const [detailPage, setDetailPage] = useState(1);
  const [detailPageSize, setDetailPageSize] = useState(10);
  const [detailRows, setDetailRows] = useState([]);
  // Data chart Card 2 diambil dari endpoint agregat masing-masing,
  // bukan lagi dari getDetailPiutangDashboard limit 1.000.000.
  const [saldoPiutangAgingChannelApiData, setSaldoPiutangAgingChannelApiData] = useState([]);
  const [performaPiutangDimensionApiData, setPerformaPiutangDimensionApiData] = useState([]);
  const [outstandingChannelApiData, setOutstandingChannelApiData] = useState([]);
  const [collectionDimensionApiData, setCollectionDimensionApiData] = useState([]);
  // Data Collections By Metode Pembayaran diambil dari API tersendiri.
  const [collectionByMetodeApiData, setCollectionByMetodeApiData] = useState([]);
  const [collectionByMetodeLoading, setCollectionByMetodeLoading] = useState(false);
  const [topPiutangPrincipalApiData, setTopPiutangPrincipalApiData] = useState([]);
  const [detailTotal, setDetailTotal] = useState(0);
  const [detailTotalPages, setDetailTotalPages] = useState(0);
  const [detailSummary, setDetailSummary] = useState({ aging: agingLabels.map(() => 0), total_outstanding: 0 });
  const [detailLoading, setDetailLoading] = useState(false);
  const [saldoJatuhTempoApiData, setSaldoJatuhTempoApiData] = useState([
    { name: 'Belum JTO', value: 0 },
    { name: 'Segera JTO', value: 0 },
    { name: 'Sudah JTO', value: 0 },
  ]);
  // Total saldo diambil langsung dari field total_saldo API.
  const [totalSaldoJatuhTempoApi, setTotalSaldoJatuhTempoApi] = useState(0);
  const [agingPiutangApiData, setAgingPiutangApiData] = useState(
    agingLabels.map((label) => ({ label, value: 0, percentage: 0 }))
  );

  const [apiCustomerOptions, setApiCustomerOptions] = useState([]);
  const [loadingCustomerOptions, setLoadingCustomerOptions] = useState(false);
  const [apiProductOptions, setApiProductOptions] = useState([]);
  const [apiCabangOptions, setApiCabangOptions] = useState([]);
  const [apiPrincipalOptions, setApiPrincipalOptions] = useState([]);
  const [apiChannelOptions, setApiChannelOptions] = useState([]);

  // Referensi filter. Customer dimuat setelah cabang dipilih; produk setelah principal dipilih.
  useEffect(() => {
    let active = true;
    const loadReferences = async () => {
      try {
        const [refCabang, refChannel, refPrincipal] = await Promise.all([
          storeSchema.actions.getReferensiByJenis('cabang_id'),
          storeSchema.actions.getReferensiByJenis('channel_id'),
          storeSchema.actions.getListPrinciple({ page: 1, limit: 9999, sortBy: 'ASC' }),
        ]);
        if (!active) return;
        if (refCabang?.status === true) setApiCabangOptions(
          mapRefOptions(refCabang.data || [], ['ur_ref', 'kd_ref'], ['kd_ref', 'cabang_id'])
        );
        if (refChannel?.status === true) setApiChannelOptions(
          mapRefOptions(refChannel.data || [], ['ur_ref', 'kd_ref'], ['kd_ref', 'channel_id'])
        );
        if (refPrincipal?.status === true) setApiPrincipalOptions(
          mapRefOptions(refPrincipal?.data?.list_data || [], ['nama_principle', 'principle'], ['principle', 'principal_id', 'principle_id'])
        );
      } catch (error) {
        console.error('ERROR GET REFERENSI DASHBOARD PIUTANG:', error);
      }
    };
    loadReferences();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    const loadCustomers = async () => {
      if (!filter.cabang.length) {
        setApiCustomerOptions([]);
        setLoadingCustomerOptions(false);
        setFilter((prev) => prev.customer.length ? ({ ...prev, customer: [] }) : prev);
        return;
      }
      try {
        setLoadingCustomerOptions(true);
        const res = await storeSchema.actions.getDataPelanggan({ page: 1, limit: 9999, cabang_id: filter.cabang });
        if (res?.status !== true) throw new Error(res?.message || 'Gagal mengambil data customer');
        const rows = unwrapDashboardResponse(res);
        const options = rows.map((x) => ({
          label: `${x?.kode_customer ?? ''}${x?.kode_customer && x?.name ? ' - ' : ''}${x?.name ?? ''}` || String(x?.kode_customer ?? ''),
          value: x?.kode_customer ?? x?.customer_id,
        })).filter((x) => x.value !== undefined && x.value !== null && String(x.value) !== '');
        if (active) setApiCustomerOptions(options);
      } catch (error) {
        console.error('ERROR GET CUSTOMER FILTER DASHBOARD:', error);
        if (active) setApiCustomerOptions([]);
      } finally {
        if (active) setLoadingCustomerOptions(false);
      }
    };
    loadCustomers();
    return () => { active = false; };
  }, [filter.cabang]);

  useEffect(() => {
    let active = true;
    const loadProducts = async () => {
      if (!filter.principal.length) {
        setApiProductOptions([]);
        setFilter((prev) => prev.produk.length ? ({ ...prev, produk: [] }) : prev);
        return;
      }
      try {
        const payload = { ...getDashboardPayload(filter), principal: filter.principal, principal_id: filter.principal };
        const res = await storeSchema.actions.getPerformaPiutangProdukDashboard(payload);
        if (res?.status !== true) throw new Error(res?.message || 'Gagal mengambil data produk');
        const rows = unwrapDashboardResponse(res);
        const options = rows.map((x) => ({
          label: x?.produk ?? x?.nama_produk ?? x?.namaProduk ?? x?.text_material ?? x?.material_desc ?? '',
          value: x?.produk_id ?? x?.material_id ?? x?.material ?? x?.produk ?? x?.nama_produk ?? x?.text_material ?? '',
        })).filter((x) => x.label && x.value !== '');
        if (active) {
          const seenProductValues = new Set();
          const uniqueOptions = options.filter((item) => {
            const key = String(item.value);
            if (seenProductValues.has(key)) return false;
            seenProductValues.add(key);
            return true;
          });
          setApiProductOptions(uniqueOptions);
        }
      } catch (error) {
        console.error('ERROR GET PRODUK FILTER DASHBOARD:', error);
        if (active) setApiProductOptions([]);
      }
    };
    loadProducts();
    return () => { active = false; };
  }, [filter.principal]);

  // Setiap API dipanggil dan disimpan secara terpisah.
  // Error di satu API tidak menghalangi API lain untuk mengisi state-nya.
  useEffect(() => {
    let active = true;
    const payload = getDashboardPayload(appliedFilter);
    // Kedua API Trend menerima seluruh filter dashboard, termasuk rentang
    // Document Date (document_date_start dan document_date_end).
    const trendPayload = getTrendDocumentDatePayload(appliedFilter);

    const loadSummary = async () => {
      updateCardLoading("summaryFallback", true);
      try {
        const response = await storeSchema.actions.getSummaryPiutangDashboard(payload);
        if (response?.status === false) throw new Error(response?.message || 'Gagal mengambil Summary Piutang');
        if (active) {
          setSummaryApiData(response);
        }
      } catch (error) {
        console.error('ERROR API getSummaryPiutangDashboard:', error);
        if (active) setSummaryApiData(null);
      } finally {
        if (active) updateCardLoading("summaryFallback", false);
      }
    };

    // KPI utama (Total Piutang sampai Piutang >360 Hari) menggunakan API khusus.
    const loadDashboardCard1 = async () => {
      updateCardLoading("card1", true);
      try {
        const action = storeSchema.actions.getDashboardCard1;

        if (typeof action !== 'function') {
          throw new Error('Action getDashboardCard1 belum tersedia');
        }

        const response = await action(payload);

        if (response?.status === false) {
          throw new Error(response?.message || 'Gagal mengambil Dashboard Card 1');
        }

        if (active) setDashboardCard1ApiData(response);
      } catch (error) {
        console.error('ERROR API getDashboardCard1:', error);
        if (active) setDashboardCard1ApiData(null);
      } finally {
        if (active) updateCardLoading("card1", false);
      }
    };

    // Tiga widget: Top Piutang Jatuh Tempo, Peringkat Cabang,
    // dan Saldo Piutang >360 menggunakan satu API.
    const loadDashboardPiutangByCabang = async () => {
      updateCardLoading("piutangCabang", true);
      try {
        const action = storeSchema.actions.getDashboardPiutangByCabang;
        if (typeof action !== 'function') {
          throw new Error('Action getDashboardPiutangByCabang belum tersedia');
        }
        const response = await action(payload);
        if (response?.status === false) {
          throw new Error(response?.message || 'Gagal mengambil Dashboard Piutang per Cabang');
        }
        if (active) setDashboardPiutangByCabangApiData(response);
      } catch (error) {
        console.error('ERROR API getDashboardPiutangByCabang:', error);
        if (active) setDashboardPiutangByCabangApiData(null);
      } finally {
        if (active) updateCardLoading("piutangCabang", false);
      }
    };

    const loadTrend = async () => {
      updateCardLoading("trend", true);
      try {
        const response = await storeSchema.actions.getTrendSaldoPiutangDashboard(trendPayload);
        if (response?.status === false) throw new Error(response?.message || 'Gagal mengambil Trend Saldo Piutang');
        if (active) setTrendApiData(response);
      } catch (error) {
        console.error('ERROR API getTrendSaldoPiutangDashboard:', error);
        if (active) setTrendApiData(null);
      } finally {
        if (active) updateCardLoading("trend", false);
      }
    };

    const loadTrendPencairan = async () => {
      updateCardLoading("trendPencairan", true);
      try {
        const action = storeSchema.actions.getTrendPencairanPiutang;

        if (typeof action !== 'function') {
          throw new Error('Action getTrendPencairanPiutang belum tersedia');
        }

        const response = await action(trendPayload);

        if (response?.status === false) {
          throw new Error(response?.message || 'Gagal mengambil Trend Pencairan Piutang');
        }

        if (active) setTrendPencairanApiData(response);
      } catch (error) {
        console.error('ERROR API getTrendPencairanPiutang:', error);
        if (active) setTrendPencairanApiData(null);
      } finally {
        if (active) updateCardLoading("trendPencairan", false);
      }
    };

    const loadSalesOpenInvoice = async () => {
      // Keenam KPI tetap loading sampai endpoint Sales & Open Invoice
      // benar-benar mengembalikan response.
      updateCardLoading("salesSummary", true);
      try {
        const action = storeSchema.actions.getSalesOpenInvoiceDashboard;
        if (typeof action !== 'function') {
          throw new Error('Action getSalesOpenInvoiceDashboard belum tersedia');
        }

        const response = await action(payload);

        if (response?.status === false) {
          throw new Error(response?.message || 'Gagal mengambil Sales & Open Invoice');
        }

        if (active) {
          setSalesOpenInvoiceApiData(response);
          updateCardLoading("salesSummary", false);
        }
      } catch (error) {
        console.error('ERROR API getSalesOpenInvoiceDashboard:', error);
        if (active) setSalesOpenInvoiceApiData(null);
        // Jika request belum mengembalikan response (misalnya koneksi gagal
        // atau masih pending), loading tidak dihentikan.
      }
    };

    const loadAnalisis = async () => {
      updateCardLoading("analisis", true);
      try {
        const response = await storeSchema.actions.getAnalisisPiutangDashboard(payload);
        if (response?.status === false) throw new Error(response?.message || 'Gagal mengambil Analisis Piutang');
        if (active) setAnalisisApiData(response);
      } catch (error) {
        console.error('ERROR API getAnalisisPiutangDashboard:', error);
        if (active) setAnalisisApiData(null);
      } finally {
        if (active) updateCardLoading("analisis", false);
      }
    };

    const loadPerformaProduk = async () => {
      updateCardLoading("performaProduk", true);
      try {
        const response = await storeSchema.actions.getPerformaPiutangProdukDashboard(payload);
        if (response?.status === false) throw new Error(response?.message || 'Gagal mengambil Performa Piutang Produk');
        if (active) setPerformaProdukApiData(response);
      } catch (error) {
        console.error('ERROR API getPerformaPiutangProdukDashboard:', error);
        if (active) setPerformaProdukApiData(null);
      } finally {
        if (active) updateCardLoading("performaProduk", false);
      }
    };

    Promise.all([
      loadSummary(),
      loadDashboardCard1(),
      loadDashboardPiutangByCabang(),
      loadTrend(),
      loadTrendPencairan(),
      loadSalesOpenInvoice(),
      loadAnalisis(),
      loadPerformaProduk(),
    ]);

    return () => { active = false; };
  }, [appliedFilter]);

  // CARD 2: setiap widget menggunakan endpoint agregat masing-masing.
  // Seluruh endpoint menerima filter dashboard yang sama.
  useEffect(() => {
    let active = true;
    const payload = getDashboardPayload(appliedFilter);

    const loadSaldoPiutangAgingChannel = async () => {
      updateCardLoading('detailChart', true);
      try {
        const action = storeSchema.actions.getSaldoPiutangByAgingChannelDashboard;
        if (typeof action !== 'function') throw new Error('Action getSaldoPiutangByAgingChannelDashboard belum tersedia');
        const response = await action(payload);
        if (response?.status === false) throw new Error(response?.message || 'Gagal mengambil Saldo Piutang by Aging & Channel');
        if (active) setSaldoPiutangAgingChannelApiData(getDashboardRows(response));
      } catch (error) {
        console.error('ERROR API getSaldoPiutangByAgingChannelDashboard:', error);
        if (active) setSaldoPiutangAgingChannelApiData([]);
      } finally {
        if (active) updateCardLoading('detailChart', false);
      }
    };

    const loadOutstandingByChannel = async () => {
      updateCardLoading('outstandingChannel', true);
      try {
        const action = storeSchema.actions.getOutstandingByChannelDashboard;
        if (typeof action !== 'function') throw new Error('Action getOutstandingByChannelDashboard belum tersedia');
        const response = await action(payload);
        if (response?.status === false) throw new Error(response?.message || 'Gagal mengambil Outstanding per Channel');
        if (active) setOutstandingChannelApiData(getDashboardRows(response));
      } catch (error) {
        console.error('ERROR API getOutstandingByChannelDashboard:', error);
        if (active) setOutstandingChannelApiData([]);
      } finally {
        if (active) updateCardLoading('outstandingChannel', false);
      }
    };

    const loadTopPiutangPrincipal = async () => {
      updateCardLoading('topPiutangPrincipal', true);
      try {
        const action = storeSchema.actions.getTopPiutangByPrincipalDashboard;
        if (typeof action !== 'function') throw new Error('Action getTopPiutangByPrincipalDashboard belum tersedia');
        const response = await action(payload);
        if (response?.status === false) throw new Error(response?.message || 'Gagal mengambil Top Piutang by Principal');
        if (active) setTopPiutangPrincipalApiData(getDashboardRows(response));
      } catch (error) {
        console.error('ERROR API getTopPiutangByPrincipalDashboard:', error);
        if (active) setTopPiutangPrincipalApiData([]);
      } finally {
        if (active) updateCardLoading('topPiutangPrincipal', false);
      }
    };

    loadSaldoPiutangAgingChannel();
    loadOutstandingByChannel();
    loadTopPiutangPrincipal();

    return () => { active = false; };
  }, [appliedFilter]);

  // Performa piutang dipanggil ulang hanya ketika filter atau dimensi berubah.
  useEffect(() => {
    let active = true;
    const loadPerformaPiutangDimension = async () => {
      updateCardLoading('performaDimension', true);
      try {
        const action = storeSchema.actions.getPerformaPiutangByDimensionDashboard;
        if (typeof action !== 'function') throw new Error('Action getPerformaPiutangByDimensionDashboard belum tersedia');
        const response = await action({
          ...getDashboardPayload(appliedFilter),
          group_by: performanceDimension,
        });
        if (response?.status === false) throw new Error(response?.message || 'Gagal mengambil Performa Piutang');
        if (active) setPerformaPiutangDimensionApiData(getDashboardRows(response));
      } catch (error) {
        console.error('ERROR API getPerformaPiutangByDimensionDashboard:', error);
        if (active) setPerformaPiutangDimensionApiData([]);
      } finally {
        if (active) updateCardLoading('performaDimension', false);
      }
    };
    loadPerformaPiutangDimension();
    return () => { active = false; };
  }, [appliedFilter, performanceDimension]);

  // Collection dipanggil ulang ketika filter atau dimensi dropdown berubah.
  useEffect(() => {
    let active = true;
    const loadCollectionByDimension = async () => {
      updateCardLoading('collectionDimension', true);
      try {
        const action = storeSchema.actions.getCollectionByDimensionDashboard;
        if (typeof action !== 'function') throw new Error('Action getCollectionByDimensionDashboard belum tersedia');
        const response = await action({
          ...getDashboardPayload(appliedFilter),
          group_by: collectionDimension,
        });
        if (response?.status === false) throw new Error(response?.message || 'Gagal mengambil Collection by Dimension');
        if (active) setCollectionDimensionApiData(getDashboardRows(response));
      } catch (error) {
        console.error('ERROR API getCollectionByDimensionDashboard:', error);
        if (active) setCollectionDimensionApiData([]);
      } finally {
        if (active) updateCardLoading('collectionDimension', false);
      }
    };
    loadCollectionByDimension();
    return () => { active = false; };
  }, [appliedFilter, collectionDimension]);

  // Collections By Metode Pembayaran menggunakan API tersendiri.
  // API dipanggil ulang ketika filter dashboard diterapkan.
  useEffect(() => {
    let active = true;

    const loadCollectionByMetode = async () => {
      setCollectionByMetodeLoading(true);

      try {
        const action = storeSchema.actions.getCollectionByMetodePembayaranDashboard;

        if (typeof action !== 'function') {
          throw new Error('Action getCollectionByMetodePembayaranDashboard belum tersedia');
        }

        const response = await action(getDashboardPayload(appliedFilter));

        if (response?.status === false) {
          throw new Error(response?.message || 'Gagal mengambil Collections By Metode Pembayaran');
        }

        if (active) {
          setCollectionByMetodeApiData(getDashboardRows(response));
        }
      } catch (error) {
        console.error('ERROR API getCollectionByMetodePembayaranDashboard:', error);
        if (active) setCollectionByMetodeApiData([]);
      } finally {
        if (active) setCollectionByMetodeLoading(false);
      }
    };

    loadCollectionByMetode();

    return () => { active = false; };
  }, [appliedFilter]);

  // Saldo Akhir by Jatuh Tempo menggunakan API tersendiri.
  useEffect(() => {
    let active = true;

    const loadSaldoJatuhTempo = async () => {
      updateCardLoading("saldoJatuhTempo", true);
      const action = storeSchema.actions.getSaldoAkhirJatuhTempoDashboard;

      if (typeof action !== 'function') {
        console.warn('Action getSaldoAkhirJatuhTempoDashboard belum tersedia.');
        setSaldoJatuhTempoApiData([
          { name: 'Belum JTO', value: 0 },
          { name: 'Segera JTO', value: 0 },
          { name: 'Sudah JTO', value: 0 },
        ]);
        setTotalSaldoJatuhTempoApi(0);
        updateCardLoading("saldoJatuhTempo", false);
        return;
      }

      try {
        const response = await action(getDashboardPayload(appliedFilter));
        if (response?.status === false) {
          throw new Error(response?.message || 'Gagal mengambil Saldo Akhir by Jatuh Tempo');
        }

        // Mendukung response Axios maupun response yang sudah berupa payload API.
        // Payload endpoint: { total_saldo, data: [{ name, value }, ...] }.
        const responseBody = response?.data ?? response;
        const body = responseBody?.total_saldo !== undefined
          ? responseBody
          : responseBody?.data?.total_saldo !== undefined
            ? responseBody.data
            : responseBody?.data ?? responseBody;

        // Total saldo diambil dari properti total_saldo pada payload API.
        const totalSaldo = Number(body?.total_saldo ?? body?.totalSaldo ?? 0) || 0;

        let rows = Array.isArray(body)
          ? body
          : Array.isArray(body?.list_data)
            ? body.list_data
            : Array.isArray(body?.data)
              ? body.data
              : Array.isArray(body?.rows)
                ? body.rows
                : Array.isArray(body?.items)
                  ? body.items
                  : null;

        const result = [
          { name: 'Belum JTO', value: 0 },
          { name: 'Segera JTO', value: 0 },
          { name: 'Sudah JTO', value: 0 },
        ];

        const normalizeCategory = (value) => String(value ?? '').trim().toUpperCase();
        const getAmount = (item) => Number(
          item?.value ?? item?.saldo ?? item?.total_outstanding ??
          item?.outstanding ?? item?.jumlah ?? 0
        ) || 0;

        if (rows) {
          rows.forEach((item) => {
            const category = normalizeCategory(
              item?.name ?? item?.kategori ?? item?.status_jto ??
              item?.statusJTO ?? item?.status_piutang
            );
            const amount = getAmount(item);

            if (category.includes('BELUM') || category.includes('NOT DUE')) {
              result[0].value += amount;
            } else if (category.includes('SEGERA') || category.includes('DUE_SOON') || category.includes('DUE SOON')) {
              result[1].value += amount;
            } else if (category.includes('SUDAH') || category.includes('OVERDUE') || category.includes('SDH JTO')) {
              result[2].value += amount;
            }
          });
        } else if (body && typeof body === 'object') {
          // Mendukung respons agregat berbentuk object.
          result[0].value = Number(body.belum_jto ?? body.belumJTO ?? body.saldo_belum_jto ?? 0) || 0;
          result[1].value = Number(body.segera_jto ?? body.segeraJTO ?? body.saldo_segera_jto ?? 0) || 0;
          result[2].value = Number(body.sudah_jto ?? body.sudahJTO ?? body.saldo_sudah_jto ?? body.overdue ?? 0) || 0;
        }

        if (active) {
          setSaldoJatuhTempoApiData(result);
          setTotalSaldoJatuhTempoApi(totalSaldo);
        }
      } catch (error) {
        console.error('ERROR API getSaldoAkhirJatuhTempoDashboard:', error);
        if (active) {
          setSaldoJatuhTempoApiData([
            { name: 'Belum JTO', value: 0 },
            { name: 'Segera JTO', value: 0 },
            { name: 'Sudah JTO', value: 0 },
          ]);
          setTotalSaldoJatuhTempoApi(0);
        }
      } finally {
        if (active) updateCardLoading("saldoJatuhTempo", false);
      }
    };

    loadSaldoJatuhTempo();
    return () => { active = false; };
  }, [appliedFilter]);

  // Aging Piutang menggunakan API tersendiri, terpisah dari Detail Piutang.
  useEffect(() => {
    let active = true;

    const loadAgingPiutang = async () => {
      updateCardLoading("agingPiutang", true);
      const action = storeSchema.actions.getAgingPiutangDashboard;

      if (typeof action !== 'function') {
        console.warn('Action getAgingPiutangDashboard belum tersedia.');
        setAgingPiutangApiData(
          agingLabels.map((label) => ({ label, value: 0, percentage: 0 }))
        );
        updateCardLoading("agingPiutang", false);
        return;
      }

      try {
        const response = await action(getDashboardPayload(appliedFilter));

        if (response?.status === false) {
          throw new Error(response?.message || 'Gagal mengambil Aging Piutang');
        }

        const body = response?.data?.data ?? response?.data ?? response;
        const rows = Array.isArray(body)
          ? body
          : Array.isArray(body?.list_data)
            ? body.list_data
            : Array.isArray(body?.data)
              ? body.data
              : Array.isArray(body?.rows)
                ? body.rows
                : Array.isArray(body?.items)
                  ? body.items
                  : [];

        const normalizedRows = agingLabels.map((label) => {
          const row = rows.find((item) => {
            const category = String(
              item?.label ?? item?.name ?? item?.aging ?? item?.kategori ?? item?.kelompok_aging ?? ''
            ).trim().toUpperCase().replace(/\s+/g, ' ');
            return category === label.toUpperCase().replace(/\s+/g, ' ');
          });

          return {
            label,
            value: Number(
              row?.value ?? row?.nominal ?? row?.saldo ?? row?.outstanding ?? row?.total_outstanding ?? 0
            ) || 0,
          };
        });

        const total = normalizedRows.reduce((sum, item) => sum + item.value, 0);
        const result = normalizedRows.map((item) => ({
          ...item,
          percentage: total > 0 ? (item.value / total) * 100 : 0,
        }));

        if (active) setAgingPiutangApiData(result);
      } catch (error) {
        console.error('ERROR API getAgingPiutangDashboard:', error);
        if (active) {
          setAgingPiutangApiData(
            agingLabels.map((label) => ({ label, value: 0, percentage: 0 }))
          );
        }
      } finally {
        if (active) updateCardLoading("agingPiutang", false);
      }
    };

    loadAgingPiutang();
    return () => { active = false; };
  }, [appliedFilter]);


  // Detail Piutang diambil terpisah agar paging dilakukan di backend.
  useEffect(() => {
    let active = true;

    const loadDetailPiutang = async () => {
      const action = storeSchema.actions.getDetailPiutangDashboard;
      if (typeof action !== 'function') {
        console.warn('Action getDetailPiutangDashboard belum tersedia.');
        setDetailRows([]);
        setDetailTotal(0);
        setDetailTotalPages(0);
        setDetailSummary({ aging: agingLabels.map(() => 0), total_outstanding: 0 });
        return;
      }

      setDetailLoading(true);
      try {
        const response = await action({
          ...getDetailPiutangPayload(appliedFilter),
          page: detailPage,
          limit: detailPageSize,
        });

        if (response?.status === false) {
          throw new Error(response?.message || 'Gagal mengambil Detail Piutang');
        }

        const body = response?.data?.data ?? response?.data ?? response;
        const rows = Array.isArray(body?.list_data)
          ? body.list_data
          : Array.isArray(body?.data)
            ? body.data
            : Array.isArray(body?.rows)
              ? body.rows
              : Array.isArray(body)
                ? body
                : [];

        const total = Number(body?.total_data ?? body?.total ?? rows.length);
        const totalPages = Number(body?.total_halaman ?? Math.ceil(total / detailPageSize));

        if (!active) return;
        setDetailRows(rows.map((item, index) => ({
          ...normalizePiutangDashboardItem(item, index),
          id: item?.id ?? item?.penjualan_id ?? `${item?.billing_no ?? 'row'}-${index}`,
          billingNo: item?.billing_no ?? item?.billingNo ?? '',
          descSalesOffice: item?.nama_cabang ?? item?.ur_ref ?? item?.desc_s_office ?? item?.sales_office ?? '',
          principal: item?.nama_principle ?? item?.principal_name ?? item?.principle ?? '',
          nama_principle: item?.nama_principle ?? '',
          namaProduk: item?.nama_produk ?? item?.text_material ?? item?.namaProduk ?? '',
          customer: item?.customer ?? item?.name_bill_to ?? item?.customer_name ?? '',
          channel: item?.channel ?? item?.desc_cust_grp4 ?? '',
          totalPenjualan: Number(item?.total_penjualan ?? item?.totalPenjualan ?? 0),
          totalCogs: Number(item?.total_cogs ?? item?.totalCogs ?? 0),
          outstanding: Number(item?.outstanding ?? 0),
          aging: Array.isArray(item?.aging)
            ? item.aging
            : agingLabels.map((_, i) => Number(item?.[`aging_${i}`] ?? 0)),
          collections_per_metode:
            item?.collections_per_metode ??
            item?.collectionsPerMetode ??
            item?.collections_by_metode ??
            item?.collectionsByMetode ??
            [],
        })));
        setDetailTotal(total);
        setDetailTotalPages(totalPages);

        const summaryFromApi = body?.summary && typeof body.summary === 'object'
          ? body.summary
          : {};
        const summaryAging = Array.isArray(summaryFromApi.aging)
          ? agingLabels.map((_, i) => Number(summaryFromApi.aging[i] ?? 0))
          : agingLabels.map((_, i) => Number(
            summaryFromApi[`aging_${i}`] ??
            summaryFromApi[`total_aging_${i}`] ??
            summaryFromApi[`aging${i}`] ??
            0
          ));
        const summaryOutstanding = Number(
          summaryFromApi.total_outstanding ??
          summaryFromApi.totalOutstanding ??
          summaryFromApi.total ??
          summaryAging.reduce((sum, value) => sum + value, 0)
        );

        setDetailSummary({
          ...summaryFromApi,
          aging: summaryAging,
          total_outstanding: summaryOutstanding,
        });
      } catch (error) {
        console.error('ERROR GET DETAIL PIUTANG DASHBOARD:', error);
        if (active) {
          setDetailRows([]);
          setDetailTotal(0);
          setDetailTotalPages(0);
          setDetailSummary({ aging: agingLabels.map(() => 0), total_outstanding: 0 });
        }
      } finally {
        if (active) setDetailLoading(false);
      }
    };

    loadDetailPiutang();
    return () => { active = false; };
  }, [appliedFilter, detailPage, detailPageSize]);

  const [activeTable, setActiveTable] =
    useState('principal');


  /* =======================================================
     FILTER OPTIONS DARI API
  ======================================================= */

  const customerOptions = useMemo(() => apiCustomerOptions, [apiCustomerOptions]);
  const productOptions = useMemo(() => apiProductOptions, [apiProductOptions]);

  // Tampilkan label pilihan filter, bukan value/ID yang dikirim ke API.
  const getSelectedFilterLabels = (options = [], values = []) => {
    const selectedValues = new Set(
      (Array.isArray(values) ? values : []).map((value) => String(value))
    );
    return options
      .filter((option) => selectedValues.has(String(option.value)))
      .map((option) => option.label)
      .filter(Boolean)
      .join(', ');
  };

  /* =======================================================
     HANDLE FILTER
  ======================================================= */

  const handleFilterChange = (name, selectedOptions) => {
    const values = Array.isArray(selectedOptions)
      ? selectedOptions.map((option) => option.value)
      : [];

    setFilter((prev) => {
      const next = { ...prev, [name]: values };
      if (name === 'cabang') next.customer = [];
      if (name === 'principal') next.produk = [];
      return next;
    });
  };


  /* =======================================================
     APPLY FILTER
  ======================================================= */

  const applyFilter = () => {
    // Reset halaman sebelum filter baru memicu request detail.
    // Ini mencegah request ganda (halaman lama lalu halaman pertama).
    setDetailPage(1);
    setAppliedFilter({ ...filter });
  };


  /* =======================================================
     RESET FILTER
  ======================================================= */

  const resetFilter = () => {

    const newDefaultFilter = {
      cabang: [],
      principal: [],
      channel: [],
      customer: [],
      produk: [],
      tanggalMulai: getOneMonthAgoDateString(),
      tanggalAkhir: getTodayDateString(),
    };


    setFilter(newDefaultFilter);
    setAppliedFilter(
      newDefaultFilter
    );

  };


  /* =======================================================
     FILTERED DATA
  ======================================================= */

  const filteredData = useMemo(
    () => detailRows || [],
    [detailRows]
  );


  /* =======================================================
     SUMMARY
  ======================================================= */

  const summary = useMemo(() => {
    const salesResponseData =
      salesOpenInvoiceApiData?.data?.data ??
      salesOpenInvoiceApiData?.data ??
      salesOpenInvoiceApiData?.list_data ??
      salesOpenInvoiceApiData;

    const salesSummary = Array.isArray(salesResponseData)
      ? salesResponseData[0]
      : salesResponseData?.summary ?? salesResponseData;

    if (
      salesSummary &&
      typeof salesSummary === 'object' &&
      !Array.isArray(salesSummary) &&
      (
        salesSummary.total_penjualan !== undefined ||
        salesSummary.total_piutang !== undefined ||
        salesSummary.total_collection !== undefined ||
        salesSummary.saldo_piutang !== undefined ||
        salesSummary.jumlah_invoice !== undefined ||
        salesSummary.invoice_outstanding !== undefined
      )
    ) {
      return {
        totalPenjualan: Number(salesSummary.total_penjualan ?? salesSummary.totalPenjualan ?? 0),
        totalPiutang: Number(salesSummary.total_piutang ?? salesSummary.totalPiutang ?? 0),
        totalCollection: Number(salesSummary.total_collection ?? salesSummary.totalCollection ?? 0),
        saldoPiutang: Number(salesSummary.saldo_piutang ?? salesSummary.saldoPiutang ?? salesSummary.total_outstanding ?? 0),
        jumlahInvoice: Number(salesSummary.jumlah_invoice ?? salesSummary.jumlahInvoice ?? 0),
        invoiceOutstanding: Number(salesSummary.invoice_outstanding ?? salesSummary.invoiceOutstanding ?? 0),
      };
    }

    // Fallback jika API Sales & Open Invoice belum memberikan summary.
    const fallbackResponseData =
      summaryApiData?.data?.summary ??
      summaryApiData?.data ??
      summaryApiData?.summary ??
      summaryApiData;

    const fallbackSummary = Array.isArray(fallbackResponseData)
      ? fallbackResponseData[0]
      : fallbackResponseData;

    if (fallbackSummary && typeof fallbackSummary === 'object' && !Array.isArray(fallbackSummary)) {
      return {
        totalPenjualan: Number(fallbackSummary.totalPenjualan ?? fallbackSummary.total_penjualan ?? 0),
        totalPiutang: Number(fallbackSummary.totalPiutang ?? fallbackSummary.total_piutang ?? 0),
        totalCollection: Number(fallbackSummary.totalCollection ?? fallbackSummary.total_collection ?? 0),
        saldoPiutang: Number(fallbackSummary.saldoPiutang ?? fallbackSummary.saldo_piutang ?? fallbackSummary.total_outstanding ?? 0),
        jumlahInvoice: Number(fallbackSummary.jumlahInvoice ?? fallbackSummary.jumlah_invoice ?? 0),
        invoiceOutstanding: Number(fallbackSummary.invoiceOutstanding ?? fallbackSummary.invoice_outstanding ?? 0),
      };
    }

    return filteredData.reduce(
      (acc, item) => {
        acc.totalPenjualan += Number(item.sales || 0);
        acc.totalPiutang += Number(item.piutang || 0);
        acc.totalCollection += Number(item.collection || 0);
        acc.saldoPiutang += Number(item.outstanding || 0);
        acc.jumlahInvoice += Number(item.invoice || 0);
        if (Number(item.outstanding || 0) > 0) {
          acc.invoiceOutstanding += Number(item.invoice || 0);
        }
        return acc;
      },
      {
        totalPenjualan: 0,
        totalPiutang: 0,
        totalCollection: 0,
        saldoPiutang: 0,
        jumlahInvoice: 0,
        invoiceOutstanding: 0,
      }
    );
  }, [salesOpenInvoiceApiData, summaryApiData, filteredData]);

  // Normalisasi respons API khusus KPI Card 1.
  // Mendukung response array, object, maupun object summary.
  const dashboardCard1 = useMemo(() => {
    const responseData =
      dashboardCard1ApiData?.data?.data ??
      dashboardCard1ApiData?.data?.summary ??
      dashboardCard1ApiData?.data ??
      dashboardCard1ApiData?.summary ??
      dashboardCard1ApiData;

    const row = Array.isArray(responseData)
      ? responseData[0] || {}
      : responseData?.summary ?? responseData ?? {};

    return {
      // Total Piutang
      totalPiutang: Number(row?.total_piutang ?? row?.totalPiutang ?? 0),
      totalPiutangBulanLalu: Number(
        row?.total_piutang_bulan_lalu ?? row?.totalPiutangBulanLalu ?? 0
      ),
      selisihTotalPiutang: row?.selisih_total_piutang ?? row?.selisihTotalPiutang,
      persentaseTotalPiutang: row?.persentase_total_piutang ?? row?.persentaseTotalPiutang,

      // DOAR
      doar: Number(row?.doar ?? row?.days_outstanding_average_receivable ?? row?.doar_hari ?? 0),
      doarBulanLalu: Number(row?.doar_bulan_lalu ?? row?.doarBulanLalu ?? 0),
      selisihDoar: row?.selisih_doar ?? row?.selisihDoar,
      persentaseDoar: row?.persentase_doar ?? row?.persentaseDoar,

      // Skor Piutang
      skorPiutang: Number(row?.skor_piutang ?? row?.skorPiutang ?? row?.score_piutang ?? 0),
      skorPiutangBulanLalu: Number(
        row?.skor_piutang_bulan_lalu ?? row?.skorPiutangBulanLalu ?? 0
      ),
      selisihSkorPiutang: row?.selisih_skor_piutang ?? row?.selisihSkorPiutang,
      persentaseSkorPiutang: row?.persentase_skor_piutang ?? row?.persentaseSkorPiutang,

      // Pencairan MTD
      pencairanMtd: Number(
        row?.pencairan_mtd ?? row?.pencairanMtd ?? row?.total_pencairan ?? row?.total_collection ?? row?.totalCollection ?? 0
      ),
      pencairanMtdBulanLalu: Number(
        row?.pencairan_mtd_bulan_lalu ?? row?.pencairanMtdBulanLalu ?? 0
      ),
      selisihPencairanMtd: row?.selisih_pencairan_mtd ?? row?.selisihPencairanMtd,
      persentasePencairanMtd: row?.persentase_pencairan_mtd ?? row?.persentasePencairanMtd,

      // Piutang Jatuh Tempo
      piutangJatuhTempo: Number(
        row?.piutang_jatuh_tempo ?? row?.piutangJatuhTempo ?? row?.saldo_sudah_jto ?? row?.sudah_jto ?? 0
      ),
      piutangJatuhTempoBulanLalu: Number(
        row?.piutang_jatuh_tempo_bulan_lalu ?? row?.piutangJatuhTempoBulanLalu ?? 0
      ),
      selisihPiutangJatuhTempo:
        row?.selisih_piutang_jatuh_tempo ?? row?.selisihPiutangJatuhTempo,
      persentasePiutangJatuhTempo:
        row?.persentase_piutang_jatuh_tempo ?? row?.persentasePiutangJatuhTempo,

      // Piutang lebih dari 360 hari
      piutangLebih360: Number(
        row?.piutang_lebih_360_hari ?? row?.piutangLebih360Hari ?? row?.piutang_lebih_360 ?? row?.saldo_aging_360 ?? row?.aging_360 ?? 0
      ),
      piutangLebih360BulanLalu: Number(
        row?.piutang_lebih_360_hari_bulan_lalu ?? row?.piutangLebih360HariBulanLalu ?? 0
      ),
      selisihPiutangLebih360:
        row?.selisih_piutang_lebih_360_hari ?? row?.selisihPiutangLebih360Hari,
      persentasePiutangLebih360:
        row?.persentase_piutang_lebih_360_hari ?? row?.persentasePiutangLebih360Hari,
    };
  }, [dashboardCard1ApiData]);


  /* =========================================================
     GRAFIK SALDO PIUTANG BY AGING & CHANNEL
  ========================================================= */

  // Data tabel Channel langsung dari endpoint getSaldoPiutangByAgingChannelDashboard.
  const channelNames = useMemo(() => (
    saldoPiutangAgingChannelApiData
      .map((item) => String(item?.channel ?? item?.name ?? item?.nama_channel ?? item?.customer_group ?? item?.desc_cust_grp4 ?? '').trim())
      .filter(Boolean)
      .sort((a, b) => a.localeCompare(b, 'id'))
  ), [saldoPiutangAgingChannelApiData]);

  const channelSummaryData = useMemo(() => {
    const rows = saldoPiutangAgingChannelApiData.map((item) => ({
      channel: String(item?.channel ?? item?.name ?? item?.nama_channel ?? item?.customer_group ?? item?.desc_cust_grp4 ?? 'Tidak diketahui'),
      total: getDashboardNumber(item, ['total', 'total_outstanding', 'outstanding', 'saldo_piutang']),
      percentage: getDashboardNumber(item, ['percentage', 'persentase', 'persentase_total']),
      blmJto2026: getDashboardNumber(item, ['blm_jto_2026', 'blmJto2026', 'belum_jto_2026']),
      sdhJto2026: getDashboardNumber(item, ['sdh_jto_2026', 'sdhJto2026', 'sudah_jto_2026']),
      blmJto2025: getDashboardNumber(item, ['blm_jto_2025', 'blmJto2025', 'belum_jto_2025']),
      sdhJto2025: getDashboardNumber(item, ['sdh_jto_2025', 'sdhJto2025', 'sudah_jto_2025']),
      sdhJtoBefore2025: getDashboardNumber(item, ['sdh_jto_before_2025', 'sdhJtoBefore2025', 'sdh_jto_sebelum_2025']),
      percentageSdhJto: getDashboardNumber(item, ['percentage_sdh_jto', 'percentageSdhJto', 'persentase_sdh_jto']),
    }));

    const apiTotal = saldoPiutangAgingChannelApiData.find((item) =>
      String(item?.channel ?? item?.name ?? item?.nama_channel ?? item?.customer_group ?? item?.desc_cust_grp4 ?? '').trim().toUpperCase() === 'TOTAL'
    );
    if (apiTotal) {
      rows.push({
        channel: 'TOTAL',
        total: getDashboardNumber(apiTotal, ['total', 'total_outstanding', 'outstanding', 'saldo_piutang']),
        percentage: getDashboardNumber(apiTotal, ['percentage', 'persentase', 'persentase_total'], 100),
        blmJto2026: getDashboardNumber(apiTotal, ['blm_jto_2026', 'blmJto2026', 'belum_jto_2026']),
        sdhJto2026: getDashboardNumber(apiTotal, ['sdh_jto_2026', 'sdhJto2026', 'sudah_jto_2026']),
        blmJto2025: getDashboardNumber(apiTotal, ['blm_jto_2025', 'blmJto2025', 'belum_jto_2025']),
        sdhJto2025: getDashboardNumber(apiTotal, ['sdh_jto_2025', 'sdhJto2025', 'sudah_jto_2025']),
        sdhJtoBefore2025: getDashboardNumber(apiTotal, ['sdh_jto_before_2025', 'sdhJtoBefore2025', 'sdh_jto_sebelum_2025']),
        percentageSdhJto: getDashboardNumber(apiTotal, ['percentage_sdh_jto', 'percentageSdhJto', 'persentase_sdh_jto']),
      });
    } else {
      const total = rows.reduce((sum, row) => sum + row.total, 0);
      rows.push({
        channel: 'TOTAL', total,
        percentage: rows.reduce((sum, row) => sum + row.percentage, 0),
        blmJto2026: rows.reduce((sum, row) => sum + row.blmJto2026, 0),
        sdhJto2026: rows.reduce((sum, row) => sum + row.sdhJto2026, 0),
        blmJto2025: rows.reduce((sum, row) => sum + row.blmJto2025, 0),
        sdhJto2025: rows.reduce((sum, row) => sum + row.sdhJto2025, 0),
        sdhJtoBefore2025: rows.reduce((sum, row) => sum + row.sdhJtoBefore2025, 0),
        percentageSdhJto: total > 0
          ? (rows.reduce((sum, row) => sum + row.sdhJto2026, 0) / total) * 100
          : 0,
      });
    }
    return rows;
  }, [saldoPiutangAgingChannelApiData]);

  const channelTableRows = useMemo(
    () => channelSummaryData.filter((row) => row.channel !== 'TOTAL'),
    [channelSummaryData]
  );


  const collectionRatio =
    summary.totalPiutang > 0
      ? (
        summary.totalCollection /
        summary.totalPiutang
      ) * 100
      : 0;


  const outstandingRatio =
    summary.totalPiutang > 0
      ? (
        summary.saldoPiutang /
        summary.totalPiutang
      ) * 100
      : 0;


  /* =======================================================
     SALDO AKHIR BY JATUH TEMPO
     Data berasal dari API khusus Saldo Akhir Jatuh Tempo.
  ======================================================= */

  const saldoJatuhTempoData = saldoJatuhTempoApiData;

  // Menggunakan total_saldo dari API getSaldoAkhirJatuhTempoDashboard.
  const totalSaldoJatuhTempo = totalSaldoJatuhTempoApi;


  /* =======================================================
     PERFORMANCE DIMENSION CONFIG
  ======================================================= */

  const performanceDimensionConfig = {

    produk: {
      label: 'Produk',
      field: 'produk',
      idField: 'produkId',
      icon: <FaBox size={13} />,
    },

    principal: {
      label: 'Principal',
      field: 'principal',
      icon: <FaBuilding size={13} />,
    },

    channel: {
      label: 'Channel',
      field: 'channel',
      icon: <FaHospital size={13} />,
    },

    customer: {
      label: 'Customer',
      field: 'customer',
      idField: 'customerId',
      icon: <FaUsers size={13} />,
    },

    cabang: {
      label: 'Cabang',
      field: 'cabang',
      icon: <FaBuilding size={13} />,
    },

  };


  const currentPerformanceConfig =
    performanceDimensionConfig[
    performanceDimension
    ];


  /* =======================================================
     PERFORMANCE CHART DATA
     Tampilkan seluruh data cabang; area chart menggunakan
     scroll vertikal agar semua cabang dapat dilihat.
  ======================================================= */

  const performanceChartData = useMemo(() => (
    performaPiutangDimensionApiData.map((item) => ({
      name: String(item?.name ?? item?.label ?? item?.nama ?? item?.produk ?? item?.nama_produk ?? item?.text_material ?? item?.customer ?? item?.name_bill_to ?? item?.principal ?? item?.nama_principle ?? item?.principal_name ?? item?.channel ?? item?.cabang ?? item?.nama_cabang ?? item?.branch ?? item?.branch_name ?? item?.customer_group ?? item?.desc_cust_grp4 ?? item?.cabang ?? item?.nama_cabang ?? 'Tidak diketahui'),
      piutang: getDashboardNumber(item, ['piutang', 'total_piutang', 'totalPiutang']),
      collection: getDashboardNumber(item, ['collection', 'total_collection', 'total_collections', 'totalCollections']),
      saldo: getDashboardNumber(item, ['saldo', 'outstanding', 'total_outstanding', 'saldo_piutang']),
    })).filter((item) => item.name !== 'Tidak diketahui')
      .sort((a, b) => b.piutang - a.piutang)
  ), [performaPiutangDimensionApiData]);


  /* =======================================================
     COLLECTION DIMENSION CONFIG
  ======================================================= */

  const collectionDimensionConfig = {

    principal: {
      label: 'Principal',
      field: 'principal',
      icon: <FaBuilding size={13} />,
    },

    channel: {
      label: 'Channel',
      field: 'channel',
      icon: <FaHospital size={13} />,
    },

    customer: {
      label: 'Customer',
      field: 'customer',
      icon: <FaUsers size={13} />,
    },

    cabang: {
      label: 'Cabang',
      field: 'cabang',
      icon: <FaBuilding size={13} />,
    },

  };


  const currentCollectionConfig =
    collectionDimensionConfig[
    collectionDimension
    ];


  /* =======================================================
     COLLECTION CHART DATA
  ======================================================= */

  const collectionChartData = useMemo(() => (
    collectionDimensionApiData.map((item) => ({
      name: String(item?.name ?? item?.label ?? item?.nama ?? item?.customer ?? item?.name_bill_to ?? item?.nama_customer ?? item?.principal ?? item?.nama_principle ?? item?.principal_name ?? item?.channel ?? item?.customer_group ?? item?.desc_cust_grp4 ?? 'Tidak diketahui'),
      collection: getDashboardNumber(item, ['collection', 'total_collection', 'total_collections', 'totalCollections', 'nominal_collection']),
    })).filter((item) => item.name !== 'Tidak diketahui')
      .sort((a, b) => b.collection - a.collection)
      .slice(0, 15)
  ), [collectionDimensionApiData]);


  /* =======================================================
   COLLECTIONS BY METODE PEMBAYARAN
======================================================= */

  // Data sudah diagregasi oleh endpoint berdasarkan metode pembayaran.
  // Tidak lagi mengambil collections_per_metode dari detailRows yang berpaginasi.
  const collectionByMetodeData = useMemo(() => (
    (collectionByMetodeApiData || [])
      .map((item) => ({
        name: String(
          item?.metode_pembayaran ??
          item?.metodePembayaran ??
          item?.metode ??
          item?.payment_method ??
          item?.method ??
          item?.name ??
          item?.label ??
          'LAINNYA'
        ).trim() || 'LAINNYA',
        collection: getDashboardNumber(item, [
          'nominal_collection',
          'nominalCollection',
          'nominal_bayar',
          'nominal_pembayaran',
          'nominal',
          'amount',
          'collection',
          'total_collection',
          'total_collections',
        ]),
      }))
      .sort((a, b) => b.collection - a.collection)
  ), [collectionByMetodeApiData]);


  const topPiutangPrincipalData = useMemo(() => (
    topPiutangPrincipalApiData.map((item) => ({
      name: String(item?.name ?? item?.principal ?? item?.nama_principle ?? item?.name_principle ?? item?.principal_name ?? item?.principle ?? 'Tidak diketahui'),
      value: getDashboardNumber(item, ['value', 'outstanding', 'total_outstanding', 'saldo_piutang', 'total_piutang']),
      percentage: getDashboardNumber(item, ['percentage', 'persentase', 'persentase_total']),
    })).filter((item) => item.name !== 'Tidak diketahui')
      .sort((a, b) => b.value - a.value)
      .slice(0, 10)
  ), [topPiutangPrincipalApiData]);


  /* =======================================================
     OUTSTANDING BY CHANNEL
     ======================================================= */

  const customerGroupChartData = useMemo(() => (
    outstandingChannelApiData.map((item) => ({
      name: String(item?.name ?? item?.channel ?? item?.nama_channel ?? item?.customer_group ?? item?.desc_cust_grp4 ?? 'Tidak diketahui'),
      value: getDashboardNumber(item, ['value', 'outstanding', 'total_outstanding', 'saldo_piutang', 'total']),
    })).filter((item) => item.name !== 'Tidak diketahui')
      .sort((a, b) => b.value - a.value)
  ), [outstandingChannelApiData]);


  /* =======================================================
     AGING DATA
     Data berasal dari API khusus Aging Piutang.
  ======================================================= */

  const agingSummary = agingPiutangApiData;



  /* =======================================================
     CUSTOM TOOLTIP
  ======================================================= */

  const CustomTooltip = ({
    active,
    payload,
    label,
  }) => {

    if (
      !active ||
      !payload ||
      !payload.length
    ) {

      return null;

    }


    return (

      <div className="
        bg-white
        border
        border-blue-100
        rounded-xl
        shadow-xl
        px-4
        py-3
      ">

        <p className="
          text-xs
          font-bold
          text-gray-700
          mb-2
        ">
          {label}
        </p>


        {payload.map(
          (item, index) => (

            <div
              key={index}
              className="
                flex
                items-center
                justify-between
                gap-6
                text-xs
                mb-1
              "
            >

              <span className="text-gray-500">
                {item.name}
              </span>


              <span className="
                font-bold
                text-gray-700
              ">
                {formatShortRupiah(
                  item.value
                )}
              </span>

            </div>

          )
        )}

      </div>

    );

  };


  /* =======================================================
     SUMMARY CARD
  ======================================================= */

  const SummaryCard = ({
    title,
    value,
    label,
    icon,
    iconBg,
    iconColor,
    footer,
    footerColor = 'text-gray-400',
  }) => {

    return (

      <div className="
        bg-white
        border
        border-blue-100
        rounded-2xl
        shadow-sm
        hover:shadow-md
        transition-all
        duration-200
        p-5
        relative
        overflow-hidden
      ">

        <div className="
          absolute
          -right-8
          -top-8
          w-24
          h-24
          rounded-full
          bg-gray-50
        " />


        <div className="relative">

          <div className="
            flex
            items-start
            justify-between
          ">

            <div className={`
              w-11
              h-11
              rounded-xl
              flex
              items-center
              justify-center
              ${iconBg}
              ${iconColor}
            `}>

              {icon}

            </div>


            <span className="
              text-[10px]
              font-bold
              text-gray-400
              uppercase
              tracking-wide
            ">
              {label}
            </span>

          </div>


          <p className="
            text-xs
            text-gray-400
            mt-4
          ">
            {title}
          </p>


          <p className="
            text-xl
            xl:text-2xl
            font-bold
            text-slate-800
            mt-1
            whitespace-nowrap
          ">
            {value}
          </p>


          {footer && (

            <div className={`
              flex
              items-center
              gap-1.5
              mt-2
              text-[11px]
              font-semibold
              ${footerColor}
            `}>

              {footer}

            </div>

          )}

        </div>

      </div>

    );

  };


  /* =======================================================
     AGING TABLE
  ======================================================= */

  const AgingTable = ({
    title,
    icon,
    data,
  }) => {

    return (

      <div className="
        bg-white
        rounded-2xl
        border
        border-blue-100
        shadow-sm
        overflow-hidden
      ">

        <div className="
          px-5
          py-4
          border-b
          border-blue-100
          flex
          items-center
          justify-between
        ">

          <div className="
            flex
            items-center
            gap-3
          ">

            <div className="
              w-10
              h-10
              rounded-xl
              bg-blue-50
              flex
              items-center
              justify-center
              text-blue-600
            ">

              {icon}

            </div>


            <div>

              <h3 className="
                font-bold
                text-slate-800
              ">
                {title}
              </h3>


              <p className="
                text-xs
                text-gray-400
                mt-0.5
              ">
                Ringkasan piutang berdasarkan aging
              </p>

            </div>

          </div>

        </div>


        <div className="overflow-x-auto">

          <table className="
            w-full
            min-w-[950px]
          ">

            <thead>

              <tr className="
                bg-gray-50
                border-b
                border-blue-100
              ">

                <th className="
                  text-left
                  px-5
                  py-3
                  text-xs
                  font-bold
                  text-gray-500
                ">
                  {title}
                </th>


                {agingLabels.map(
                  (label) => (

                    <th
                      key={label}
                      className="
                        text-right
                        px-3
                        py-3
                        text-[11px]
                        font-bold
                        text-gray-500
                        whitespace-nowrap
                      "
                    >
                      {label}
                    </th>

                  )
                )}


                <th className="
                  text-right
                  px-5
                  py-3
                  text-[11px]
                  font-bold
                  text-gray-500
                ">
                  Total
                </th>

              </tr>

            </thead>


            <tbody>

              {data.length === 0 ? (

                <tr>

                  <td
                    colSpan={
                      agingLabels.length + 2
                    }
                    className="
                      px-4
                      py-12
                      text-center
                      text-gray-400
                    "
                  >
                    Tidak ada data
                  </td>

                </tr>

              ) : (

                data.map(
                  (row, index) => {

                    const total =
                      row.aging.reduce(
                        (sum, value) =>
                          sum + value,
                        0
                      );


                    return (

                      <tr
                        key={index}
                        className="
                          border-b
                          border-gray-50
                          hover:bg-blue-50/30
                          transition
                        "
                      >

                        <td className="
                          px-5
                          py-3
                        ">

                          <div className="
                            flex
                            items-center
                            gap-2
                          ">

                            <div className="
                              w-7
                              h-7
                              rounded-lg
                              bg-blue-50
                              text-blue-600
                              flex
                              items-center
                              justify-center
                              shrink-0
                            ">

                              {title ===
                                'Per Channel'
                                ? (
                                  <FaHospital
                                    size={12}
                                  />
                                )
                                : title ===
                                  'Per Customer'
                                  ? (
                                    <FaUsers
                                      size={12}
                                    />
                                  )
                                  : (
                                    <FaBuilding
                                      size={12}
                                    />
                                  )}

                            </div>


                            <span className="
                              text-xs
                              font-semibold
                              text-gray-700
                              whitespace-nowrap
                            ">
                              {row.name}
                            </span>

                          </div>

                        </td>


                        {row.aging.map(
                          (value, i) => (

                            <td
                              key={i}
                              className="
                                px-3
                                py-3
                                text-right
                                text-xs
                                text-gray-600
                                whitespace-nowrap
                              "
                            >
                              {formatRupiah(
                                value
                              )}
                            </td>

                          )
                        )}


                        <td className="
                          px-5
                          py-3
                          text-right
                          text-xs
                          font-bold
                          text-blue-700
                          whitespace-nowrap
                        ">
                          {formatRupiah(total)}
                        </td>

                      </tr>

                    );

                  }
                )

              )}

            </tbody>


            <tfoot>

              <tr className="
                bg-blue-900
                text-white
              ">

                <td className="
                  px-5
                  py-3
                  font-bold
                  text-xs
                ">
                  Grand Total
                </td>


                {agingLabels.map(
                  (_, i) => {

                    const total =
                      data.reduce(
                        (sum, row) =>
                          sum +
                          (
                            row.aging[i] ||
                            0
                          ),
                        0
                      );


                    return (

                      <td
                        key={i}
                        className="
                          px-3
                          py-3
                          text-right
                          font-semibold
                          text-xs
                          whitespace-nowrap
                        "
                      >
                        {formatRupiah(
                          total
                        )}
                      </td>

                    );

                  }
                )}


                <td className="
                  px-5
                  py-3
                  text-right
                  font-bold
                  text-xs
                ">

                  {formatRupiah(
                    data.reduce(
                      (grand, row) =>
                        grand +
                        row.aging.reduce(
                          (sum, value) =>
                            sum + value,
                          0
                        ),
                      0
                    )
                  )}

                </td>

              </tr>

            </tfoot>

          </table>

        </div>

      </div>

    );

  };


  /* =======================================================
     BUILD AGING TABLE DATA
  ======================================================= */

  const buildAgingData = (
    sourceData,
    keyName
  ) => {

    const grouped = {};


    sourceData.forEach((item) => {

      const key =
        item[keyName];


      if (!key) {
        return;
      }


      if (!grouped[key]) {

        grouped[key] = {
          name: key,
          aging: [
            0,
            0,
            0,
            0,
            0,
            0,
            0,
          ],
        };

      }


      const agingIndex =
        agingLabels.indexOf(
          getAgingCategory(
            item.aging
          )
        );


      if (agingIndex >= 0) {

        grouped[key].aging[
          agingIndex
        ] += item.outstanding;

      }

    });


    return Object.values(
      grouped
    );

  };


  /* =======================================================
     PRODUK TABLE
  ======================================================= */

  const ProdukTable = ({
    data,
  }) => {

    return (

      <div className="
        bg-white
        rounded-2xl
        border
        border-blue-100
        shadow-sm
        overflow-hidden
      ">

        <div className="
          px-5
          py-4
          border-b
          border-blue-100
          flex
          items-center
          gap-3
        ">

          <div className="
            w-10
            h-10
            rounded-xl
            bg-orange-50
            text-orange-500
            flex
            items-center
            justify-center
          ">
            <FaBox />
          </div>


          <div>

            <h3 className="
              font-bold
              text-slate-800
            ">
              Detail Produk
            </h3>


            <p className="
              text-xs
              text-gray-400
            ">
              Detail transaksi berdasarkan produk
            </p>

          </div>

        </div>


        <div className="overflow-x-auto">

          <table className="
            w-full
            min-w-[1450px]
            text-xs
          ">

            <thead>

              <tr className="
                bg-gray-50
                text-gray-500
              ">

                <th className="px-4 py-3 text-center">
                  No
                </th>

                <th className="px-4 py-3 text-left">
                  Cabang
                </th>

                <th className="px-4 py-3 text-left">
                  Billing No
                </th>

                <th className="px-4 py-3 text-left">
                  Tanggal
                </th>

                <th className="px-4 py-3 text-left">
                  Material
                </th>

                <th className="px-4 py-3 text-left">
                  Nama Produk
                </th>

                <th className="px-4 py-3 text-left">
                  Principal
                </th>

                <th className="px-4 py-3 text-left">
                  Customer
                </th>

                <th className="px-4 py-3 text-left">
                  Channel
                </th>

                <th className="px-4 py-3 text-right">
                  Qty
                </th>

                <th className="px-4 py-3 text-center">
                  Unit
                </th>

                <th className="px-4 py-3 text-right">
                  Harga
                </th>

                <th className="px-4 py-3 text-right">
                  Discount
                </th>

                <th className="px-4 py-3 text-right">
                  Penjualan
                </th>

                <th className="px-4 py-3 text-right">
                  Tax
                </th>

                <th className="px-4 py-3 text-right">
                  COGS
                </th>

                <th className="px-4 py-3 text-center">
                  SLED
                </th>

              </tr>

            </thead>


            <tbody>

              {data.length === 0 ? (

                <tr>

                  <td
                    colSpan={17}
                    className="
                      px-4
                      py-12
                      text-center
                      text-gray-400
                    "
                  >
                    Tidak ada data produk
                  </td>

                </tr>

              ) : (

                data.map(
                  (row, index) => (

                    <tr
                      key={row.id}
                      className="
                        border-t
                        border-blue-100
                        hover:bg-blue-50/30
                        transition
                      "
                    >

                      <td className="
                        px-4
                        py-3
                        text-center
                        text-gray-400
                      ">
                        {index + 1}
                      </td>


                      <td className="
                        px-4
                        py-3
                      ">

                        <div className="
                          flex
                          flex-col
                        ">

                          <span className="
                            font-semibold
                            text-gray-700
                          ">
                            {row.descSalesOffice}
                          </span>


                          <span className="
                            text-[10px]
                            text-gray-400
                          ">
                            {row.salesOffice}
                          </span>

                        </div>

                      </td>


                      <td className="
                        px-4
                        py-3
                        font-semibold
                        text-blue-600
                      ">
                        {row.billingNo}
                      </td>


                      <td className="
                        px-4
                        py-3
                        text-gray-600
                        whitespace-nowrap
                      ">
                        {formatDate(
                          row.tanggal
                        )}
                      </td>


                      <td className="
                        px-4
                        py-3
                        text-gray-600
                      ">
                        {row.material}
                      </td>


                      <td className="
                        px-4
                        py-3
                        font-semibold
                        text-gray-700
                      ">
                        {row.namaProduk}
                      </td>


                      <td className="
                        px-4
                        py-3
                        text-gray-600
                      ">
                        {row.principal}
                      </td>


                      <td className="
                        px-4
                        py-3
                        text-gray-600
                      ">
                        {row.customer}
                      </td>


                      <td className="px-4 py-3">

                        <span className="
                          px-2
                          py-1
                          rounded-full
                          bg-blue-50
                          text-blue-600
                          font-semibold
                        ">
                          {row.channel}
                        </span>

                      </td>


                      <td className="
                        px-4
                        py-3
                        text-right
                        font-semibold
                      ">
                        {formatNumber(
                          row.quantity
                        )}
                      </td>


                      <td className="
                        px-4
                        py-3
                        text-center
                      ">
                        {row.salesUnit}
                      </td>


                      <td className="
                        px-4
                        py-3
                        text-right
                        whitespace-nowrap
                      ">
                        {formatRupiah(
                          row.unitPrice
                        )}
                      </td>


                      <td className="
                        px-4
                        py-3
                        text-right
                        text-orange-500
                        whitespace-nowrap
                      ">
                        {formatRupiah(
                          row.totalDiscount
                        )}
                      </td>


                      <td className="
                        px-4
                        py-3
                        text-right
                        font-bold
                        text-blue-700
                        whitespace-nowrap
                      ">
                        {formatRupiah(
                          row.totalPenjualan
                        )}
                      </td>


                      <td className="
                        px-4
                        py-3
                        text-right
                        whitespace-nowrap
                      ">
                        {formatRupiah(
                          row.taxAmount
                        )}
                      </td>


                      <td className="
                        px-4
                        py-3
                        text-right
                        whitespace-nowrap
                      ">
                        {formatRupiah(
                          row.totalCogs
                        )}
                      </td>


                      <td className="
                        px-4
                        py-3
                        text-center
                        whitespace-nowrap
                      ">
                        {row.sled}
                      </td>

                    </tr>

                  )
                )

              )}

            </tbody>

          </table>

        </div>

      </div>

    );

  };


  const DetailPiutangTable = ({
    data,
    page = 1,
    pageSize = 10,
    total = 0,
    totalPages = 0,
    summary = { aging: agingLabels.map(() => 0), total_outstanding: 0 },
    loading = false,
    onPageChange = () => { },
    onPageSizeChange = () => { },
  }) => {
    const agingColumns = [
      { label: '0–30 Hari', getValue: (aging) => Number(aging?.[0] || 0), summaryIndex: 0 },
      { label: '31–45 Hari', getValue: (aging) => Number(aging?.[1] || 0), summaryIndex: 1 },
      { label: '46–60 Hari', getValue: (aging) => Number(aging?.[2] || 0), summaryIndex: 2 },
      { label: '61–90 Hari', getValue: (aging) => Number(aging?.[3] || 0), summaryIndex: 3 },
      { label: '91–180 Hari', getValue: (aging) => Number(aging?.[4] || 0), summaryIndex: 4 },
      { label: '181–360 Hari', getValue: (aging) => Number(aging?.[5] || 0), summaryIndex: 5 },
      { label: '> 360 Hari', getValue: (aging) => Number(aging?.[6] || 0), summaryIndex: 6 },
    ];

    return (
      <section className="overflow-hidden rounded-2xl border border-[#d8e5f5] bg-white shadow-[0_4px_18px_rgba(15,55,105,0.08)]">
        <div className="flex flex-col gap-3 bg-gradient-to-r from-[#0a3470] via-[#104b91] to-[#082b59] px-5 py-4 text-white sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 text-lg">
              <FaFileInvoiceDollar />
            </div>
            <div>
              <h3 className="text-base font-extrabold tracking-tight">Detail Piutang</h3>
              <p className="mt-0.5 text-[10px] text-blue-100">Informasi detail piutang per pelanggan dan aging</p>
            </div>
          </div>
        </div>

        <div className="max-h-[480px] overflow-auto">
          <table className="w-full min-w-[1300px] border-collapse text-[11px]">
            <thead className="sticky top-0 z-20">
              <tr className="bg-[#f1f6fd] text-[#17345d]">
                <th className="border-b border-r border-[#dfe8f3] px-3 py-3 text-center font-extrabold">No</th>
                <th className="border-b border-r border-[#dfe8f3] px-3 py-3 text-center font-extrabold">Cabang</th>
                <th className="border-b border-r border-[#dfe8f3] px-3 py-3 text-center font-extrabold">Customer</th>
                <th className="border-b border-r border-[#dfe8f3] px-3 py-3 text-center font-extrabold">Channel</th>
                <th className="border-b border-r border-[#dfe8f3] px-3 py-3 text-center font-extrabold">Principal</th>
                <th className="border-b border-r border-[#dfe8f3] px-3 py-3 text-center font-extrabold">Total Piutang</th>
                {agingColumns.map((column) => (
                  <th key={column.label} className="whitespace-nowrap border-b border-r border-[#dfe8f3] px-3 py-3 text-center font-extrabold">
                    {column.label}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={13} className="px-4 py-14 text-center font-semibold text-blue-600">
                    <span className="mr-2 inline-block h-4 w-4 animate-spin rounded-full border-2 border-blue-100 border-t-blue-600 align-middle" />
                    Memuat data...
                  </td>
                </tr>
              ) : data.length === 0 ? (
                <tr>
                  <td colSpan={13} className="px-4 py-14 text-center text-slate-400">
                    Tidak ada data Detail Piutang
                  </td>
                </tr>
              ) : (
                data.map((row, index) => {
                  const agingValues = Array.isArray(row.aging) ? row.aging : [];
                  const rowTotal = agingValues.reduce((sum, value) => sum + (Number(value) || 0), 0);

                  return (
                    <tr key={row.id ?? `${row.descSalesOffice}-${row.customer}-${index}`} className="transition-colors hover:bg-[#f5f9ff] text-nowrap">
                      <td className="border-b border-r border-[#e5edf6] px-3 py-3 text-center text-slate-500">
                        {((page - 1) * pageSize) + index + 1}
                      </td>
                      <td className="whitespace-nowrap border-b border-r border-[#e5edf6] px-3 py-3 font-medium text-slate-700">{row.descSalesOffice || '-'}</td>
                      <td className="border-b border-r border-[#e5edf6] px-3 py-3 font-medium text-slate-700">{row.customer || '-'}</td>
                      <td className="whitespace-nowrap border-b border-r border-[#e5edf6] px-3 py-3 text-slate-600">{row.channel || '-'}</td>
                      <td className="whitespace-nowrap border-b border-r border-[#e5edf6] px-3 py-3 text-slate-700">{row.nama_principle || '-'}</td>
                      <td className="whitespace-nowrap border-b border-r border-[#e5edf6] px-3 py-3 text-right font-bold text-[#173f79]">
                        {formatRupiah(rowTotal)}
                      </td>
                      {agingColumns.map((column) => (
                        <td key={column.label} className="whitespace-nowrap border-b border-r border-[#e5edf6] px-3 py-3 text-right text-slate-600">
                          {formatRupiah(column.getValue(agingValues))}
                        </td>
                      ))}
                    </tr>
                  );
                })
              )}
            </tbody>

            <tfoot className="sticky bottom-0 z-20">
              <tr className="bg-[#e5efff] text-[#103b78] shadow-[0_-2px_7px_rgba(15,55,105,0.08)]">
                <td colSpan={5} className="border-t border-r border-[#cbdcf2] px-4 py-3 font-extrabold">Total</td>
                <td className="whitespace-nowrap border-t border-r border-[#cbdcf2] px-3 py-3 text-right font-extrabold">
                  {formatRupiah(Number(summary?.total_outstanding ?? summary?.totalOutstanding ?? 0))}
                </td>
                {agingColumns.map((column) => {
                  const value = column.summaryValue !== undefined
                    ? column.summaryValue
                    : Number(summary?.aging?.[column.summaryIndex] ?? 0);
                  return (
                    <td key={column.label} className="whitespace-nowrap border-t border-r border-[#cbdcf2] px-3 py-3 text-right font-bold">
                      {formatRupiah(value)}
                    </td>
                  );
                })}
              </tr>
            </tfoot>
          </table>
        </div>

        <div className="flex flex-col gap-2 border-t border-[#e1eaf5] bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-[10px] text-slate-500">
            Menampilkan {total === 0 ? 0 : ((page - 1) * pageSize) + 1}–{Math.min(page * pageSize, total)} dari {total} data
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="text-[10px] font-semibold text-slate-500">Baris:</label>
            <select
              value={pageSize}
              onChange={(event) => onPageSizeChange(Number(event.target.value))}
              className="h-8 rounded-lg border border-[#d8e5f5] bg-white px-2 text-[10px] text-slate-600 outline-none focus:border-blue-400"
            >
              {[5, 10, 25, 50, 100].map((size) => (
                <option key={size} value={size}>{size}</option>
              ))}
            </select>
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => onPageChange(page - 1)}
              className="h-8 rounded-lg border border-[#d8e5f5] px-3 text-[10px] font-bold text-[#17477f] transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-40"
            >Sebelumnya</button>
            <span className="px-1 text-[10px] text-slate-500">Halaman {totalPages === 0 ? 0 : page} dari {totalPages}</span>
            <button
              type="button"
              disabled={page >= totalPages || loading || totalPages === 0}
              onClick={() => onPageChange(page + 1)}
              className="h-8 rounded-lg border border-[#d8e5f5] px-3 text-[10px] font-bold text-[#17477f] transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-40"
            >Berikutnya</button>
          </div>
        </div>
      </section>
    );
  };


  /* =======================================================
     FILTERED PRODUCT
  ======================================================= */

  const filteredProdukData = useMemo(() => {
    return unwrapDashboardResponse(performaProdukApiData).map((item, index) => ({
      ...item,
      id: item?.id ?? item?.material_id ?? item?.material ?? index,
      billingNo: item?.billingNo ?? item?.billing_no ?? item?.no_invoice ?? '',
      tanggal: item?.tanggal ?? item?.document_date ?? item?.posting_date ?? '',
      descSalesOffice: item?.nama_cabang ?? item?.name_cabang ?? item?.descSalesOffice ?? item?.desc_s_office ?? item?.cabang ?? item?.sales_office ?? '',
      principal: item?.nama_principle ?? item?.name_principle ?? item?.principal_name ?? item?.principal ?? item?.principle ?? item?.principal_id ?? '',
      customer: item?.customer ?? item?.name_bill_to ?? item?.nama_customer ?? '',
      channel: item?.channel ?? item?.customer_group ?? item?.desc_cust_grp4 ?? '',
      namaProduk: item?.namaProduk ?? item?.nama_produk ?? item?.produk ?? item?.text_material ?? item?.material_desc ?? '',
      totalPenjualan: Number(item?.totalPenjualan ?? item?.total_penjualan ?? item?.sales ?? 0),
      totalCOGS: Number(item?.totalCOGS ?? item?.total_cogs ?? 0),
      outstanding: Number(item?.outstanding ?? item?.saldo_piutang ?? item?.saldoPiutang ?? 0),
      collection: Number(item?.collection ?? item?.total_collection ?? item?.pembayaran ?? 0),
      aging: Array.isArray(item?.aging) ? item.aging : agingLabels.map((_, i) => Number(item?.[`aging_${i}`] ?? 0)),
    }));
  }, [performaProdukApiData]);

  const filteredPiutangProdukData = useMemo(() => filteredProdukData, [filteredProdukData]);


  /* =======================================================
     SUMMARY DATA FROM DETAIL PIUTANG
     ======================================================= */

  const summaryData = useMemo(() => {
    const total = filteredPiutangProdukData.length;

    const totalBilling = new Set(
      filteredPiutangProdukData
        .map((item) => item.billingNo)
        .filter(Boolean)
    ).size;

    const totalPenjualan = filteredPiutangProdukData.reduce(
      (sum, item) => sum + (Number(item.totalPenjualan) || 0),
      0
    );

    const totalCOGS = filteredPiutangProdukData.reduce(
      (sum, item) => sum + (Number(item.totalCogs) || 0),
      0
    );

    const totalMargin = totalPenjualan - totalCOGS;

    return {
      total,
      totalBilling,
      totalPenjualan,
      totalCOGS,
      totalMargin,
    };
  }, [filteredPiutangProdukData]);


  /* =======================================================
     EMPTY STATE
  ======================================================= */

  const EmptyState = () => {

    return (

      <div className="
        bg-white
        border
        border-blue-100
        rounded-2xl
        p-12
        text-center
        shadow-sm
      ">

        <div className="
          w-14
          h-14
          mx-auto
          rounded-2xl
          bg-gray-100
          text-gray-400
          flex
          items-center
          justify-center
          mb-4
        ">
          <FaChartBar size={22} />
        </div>


        <h3 className="
          font-bold
          text-gray-700
        ">
          Data tidak ditemukan
        </h3>


        <p className="
          text-xs
          text-gray-400
          mt-1
        ">
          Silakan ubah kombinasi filter untuk melihat data lainnya.
        </p>

      </div>

    );

  };


  /* =========================================================
     WIDGET 3 KOLOM:
     1. TOP PIUTANG JATUH TEMPO BERDASARKAN CHANNEL
     2. PERINGKAT CABANG BERDASARKAN SKOR KINERJA PIUTANG
     3. SALDO PIUTANG >360 HARI
  ========================================================= */

  // Tiga widget ini menggunakan satu endpoint dan satu payload filter.
  const dashboardPiutangByCabang = useMemo(() => {
    const root =
      dashboardPiutangByCabangApiData?.data?.data ??
      dashboardPiutangByCabangApiData?.data ??
      dashboardPiutangByCabangApiData?.result ??
      dashboardPiutangByCabangApiData ??
      {};

    const asRows = (value) => {
      if (Array.isArray(value)) return value;
      if (Array.isArray(value?.list_data)) return value.list_data;
      if (Array.isArray(value?.data)) return value.data;
      if (Array.isArray(value?.rows)) return value.rows;
      if (Array.isArray(value?.items)) return value.items;
      return [];
    };

    const rawTop = root?.top_piutang ?? [];
    let topGroups = [];

    // Bentuk response dapat berupa array group channel atau array data flat.
    if (Array.isArray(rawTop) && rawTop.some((item) =>
      Array.isArray(item?.rows) || Array.isArray(item?.list_data) || Array.isArray(item?.data)
    )) {
      topGroups = rawTop.map((group) => ({
        label: group?.channel ?? group?.nama_channel ?? group?.label ?? group?.customer_group ?? 'Tidak diketahui',
        rows: asRows(group?.rows ?? group?.list_data ?? group?.data ?? group?.items),
        total: Number(group?.total_overdue ?? group?.total ?? group?.total_piutang ?? 0),
      }));
    } else {
      const flatRows = asRows(rawTop);
      const grouped = flatRows.reduce((acc, item) => {
        const label = String(item?.channel ?? item?.nama_channel ?? item?.customer_group ?? item?.desc_cust_grp4 ?? '').trim();
        if (!label) return acc;
        if (!acc[label]) acc[label] = [];
        acc[label].push(item);
        return acc;
      }, {});
      topGroups = Object.entries(grouped).map(([label, rows]) => ({ label, rows }));
    }

    topGroups = topGroups.map((group) => {
      const rows = group.rows
        .map((item) => ({
          customer: item?.customer ?? item?.nama_customer ?? item?.name_bill_to ?? item?.customer_name ?? '-',
          tahun: String(item?.tahun ?? item?.tanggal ?? item?.posting_date ?? item?.document_date ?? '').slice(0, 4) || '-',
          value: Number(item?.saldo_piutang ?? item?.outstanding ?? item?.nominal_overdue ?? item?.total_piutang ?? item?.value ?? 0),
          aging: Number(item?.aging ?? item?.aging_hari ?? item?.umur_piutang ?? 0),
        }))
        .sort((a, b) => b.value - a.value)
        .slice(0, 10);
      return {
        label: group.label,
        rows,
        total: Number(group.total) || rows.reduce((sum, item) => sum + item.value, 0),
      };
    }).filter((group) => group.rows.length > 0);

    const peringkatCabang = asRows(root?.peringkat_cabang)
      .map((item) => ({
        branch: item?.nama_cabang ?? item?.cabang ?? item?.branch ?? item?.ur_ref ?? item?.desc_s_office ?? '-',
        score: Number(item?.skor_piutang ?? item?.score ?? item?.skor ?? item?.nilai_skor ?? 0),
      }))
      .filter((item) => item.branch !== '-')
      .sort((a, b) => b.score - a.score)
      .map((item, index) => ({ ...item, rank: index + 1 }));

    const saldoPiutang = asRows(root?.saldo_piutang)
      .map((item) => ({
        branch: item?.nama_cabang ?? item?.cabang ?? item?.branch ?? item?.ur_ref ?? item?.desc_s_office ?? '-',
        value: Number(item?.saldo_piutang ?? item?.saldo_lebih_360 ?? item?.piutang_lebih_360_hari ?? item?.outstanding ?? item?.value ?? item?.total ?? 0),
      }))
      .filter((item) => item.branch !== '-')
      .sort((a, b) => b.value - a.value);

    return { topPiutang: topGroups, peringkatCabang, saldoPiutang };
  }, [dashboardPiutangByCabangApiData]);

  const topJatuhTempoChannelData = dashboardPiutangByCabang.topPiutang;
  const branchScoreData = dashboardPiutangByCabang.peringkatCabang;
  const piutang360BranchData = dashboardPiutangByCabang.saldoPiutang;

  /* =======================================================
     DATA VISUAL DASHBOARD
     Data tetap berasal dari endpoint yang sudah digunakan.
  ======================================================= */

  const trendDashboardData = useMemo(() => {
    const saldoRows = unwrapDashboardResponse(trendApiData);
    const collectionRows = unwrapDashboardResponse(trendPencairanApiData);
    const monthKey = (row) => String(
      row?.bulan ?? row?.month ?? row?.label_periode ?? row?.periode ?? row?.nama_bulan ?? ''
    ).trim();

    const collectionByMonth = new Map(
      collectionRows.map((row) => [
        monthKey(row),
        getDashboardNumber(row, [
          'realisasi', 'collection', 'total_collection', 'total_collections',
          'total_pencairan', 'pencairan', 'nominal_collection'
        ])
      ])
    );

    return saldoRows.map((row) => {
      const month = monthKey(row);
      return {
        month,
        saldoPiutang: getDashboardNumber(row, [
          'saldoPiutang', 'saldo_piutang', 'outstanding', 'total_outstanding', 'saldo'
        ]),
        collection: collectionByMonth.get(month) ?? getDashboardNumber(row, [
          'collection', 'total_collection', 'total_collections', 'realisasi', 'pencairan'
        ]),
        overduePct: getDashboardNumber(row, [
          'overduePct', 'overdue_pct', 'persentase_overdue', 'overdue_ratio'
        ]),
      };
    }).filter((row) => row.month);
  }, [trendApiData, trendPencairanApiData]);

  const agingChartRows = useMemo(() => (
    (agingSummary || []).map((row) => ({
      name: row.label,
      value: Number(row.value) || 0,
      percentage: Number(row.percentage) || 0,
    })).filter((row) => row.value > 0)
  ), [agingSummary]);

  const statusJtoChartRows = useMemo(() => (
    (saldoJatuhTempoData || []).map((row) => ({
      name: row.name,
      value: Number(row.value) || 0,
    })).filter((row) => row.value > 0)
  ), [saldoJatuhTempoData]);

  const channelDonutRows = useMemo(() => (
    customerGroupChartData.map((row) => ({
      name: row.name,
      value: Number(row.value) || 0,
    })).filter((row) => row.value > 0)
  ), [customerGroupChartData]);

  const totalChannelOutstanding = channelDonutRows.reduce((sum, row) => sum + row.value, 0);
  const totalAgingOutstanding = agingChartRows.reduce((sum, row) => sum + row.value, 0);
  const totalStatusOutstanding = totalSaldoJatuhTempo;

  const insightItems = [
    {
      icon: <FaArrowUp />,
      color: 'bg-emerald-50 text-emerald-600',
      text: dashboardCard1.pencairanMtd > 0
        ? `Collection periode ini mencapai ${formatShortRupiah(dashboardCard1.pencairanMtd)}.`
        : 'Belum ada data pencairan pada periode yang dipilih.',
    },
    {
      icon: <FaExclamationTriangle />,
      color: 'bg-orange-50 text-orange-600',
      text: dashboardCard1.piutangJatuhTempo > 0
        ? `Saldo piutang jatuh tempo sebesar ${formatShortRupiah(dashboardCard1.piutangJatuhTempo)} perlu menjadi prioritas penagihan.`
        : 'Tidak terdapat saldo jatuh tempo pada data KPI yang diterima.',
    },
    {
      icon: <FaBuilding />,
      color: 'bg-white/15 text-white ring-1 ring-white/20 shadow-inner',
      text: branchScoreData.length
        ? `${branchScoreData[0].branch} berada pada peringkat teratas berdasarkan skor piutang.`
        : 'Data peringkat cabang belum tersedia.',
    },
  ];

  const chartCardClass = "relative min-w-0 rounded-2xl border border-[#dce7f5] bg-white p-4 shadow-[0_3px_14px_rgba(18,55,100,0.07)]";
  const chartTitleClass = "text-sm font-extrabold tracking-tight text-[#102b50]";
  const chartSubtitleClass = "mt-1 text-[10px] text-slate-400";

  return (
    <div className="min-h-screen bg-[#edf3fb] p-3 md:p-5">
      <div className="mx-auto max-w-[1800px] space-y-4">

        {/* FILTER SELALU DI BAGIAN PALING ATAS */}
        <section className="overflow-visible rounded-2xl border border-[#d7e4f5] bg-white shadow-[0_4px_18px_rgba(15,55,105,0.07)]">
          <div className="flex flex-col gap-3 rounded-t-2xl bg-gradient-to-r from-[#0a3470] via-[#104b91] to-[#082b59] px-4 py-3 text-white sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15">
                <FaFilter size={16} />
              </div>
              <div>
                <h1 className="text-base font-extrabold">Filter Dashboard Piutang</h1>
                <p className="text-[10px] text-blue-100">Pilih parameter untuk memperbarui seluruh ringkasan dan grafik</p>
              </div>
            </div>
            <div className="rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-[10px] text-blue-50">
              Periode aktif: <span className="font-bold text-white">{formatDate(appliedFilter.tanggalMulai)} – {formatDate(appliedFilter.tanggalAkhir)}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 items-start gap-3 p-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="min-w-0">
              <label className="mb-1.5 block text-xs font-bold text-slate-600">Cabang</label>
              <Select
                maxMenuHeight={240} isMulti closeMenuOnSelect={false} hideSelectedOptions={false} isClearable
                options={apiCabangOptions}
                value={apiCabangOptions.filter((option) => (filter.cabang || []).some((value) => String(value) === String(option.value)))}
                onChange={(selected) => handleFilterChange('cabang', selected || [])}
                components={dashboardFilterSelectComponents} styles={dashboardFilterSelectStyles}
                placeholder="Pilih cabang..." noOptionsMessage={() => "Tidak ada data"}
              />
            </div>
            <div className="min-w-0">
              <label className="mb-1.5 block text-xs font-bold text-slate-600">Principal</label>
              <Select
                maxMenuHeight={240} isMulti closeMenuOnSelect={false} hideSelectedOptions={false} isClearable
                options={apiPrincipalOptions}
                value={apiPrincipalOptions.filter((option) => (filter.principal || []).some((value) => String(value) === String(option.value)))}
                onChange={(selected) => handleFilterChange('principal', selected || [])}
                components={dashboardFilterSelectComponents} styles={dashboardFilterSelectStyles}
                placeholder="Pilih principal..." noOptionsMessage={() => "Tidak ada data"}
              />
            </div>
            <div className="min-w-0">
              <label className="mb-1.5 block text-xs font-bold text-slate-600">Channel</label>
              <Select
                maxMenuHeight={240} isMulti closeMenuOnSelect={false} hideSelectedOptions={false} isClearable
                options={apiChannelOptions}
                value={apiChannelOptions.filter((option) => (filter.channel || []).some((value) => String(value) === String(option.value)))}
                onChange={(selected) => handleFilterChange('channel', selected || [])}
                components={dashboardFilterSelectComponents} styles={dashboardFilterSelectStyles}
                placeholder="Pilih channel..." noOptionsMessage={() => "Tidak ada data"}
              />
            </div>
            <div className="min-w-0">
              <label className="mb-1.5 block text-xs font-bold text-slate-600">Customer</label>
              <Select
                maxMenuHeight={240} isMulti closeMenuOnSelect={false} hideSelectedOptions={false} isClearable
                isDisabled={!filter.cabang.length || loadingCustomerOptions} isLoading={loadingCustomerOptions}
                options={customerOptions}
                value={customerOptions.filter((option) => (filter.customer || []).some((value) => String(value) === String(option.value)))}
                onChange={(selected) => handleFilterChange('customer', selected || [])}
                components={dashboardFilterSelectComponents} styles={dashboardFilterSelectStyles}
                placeholder={!filter.cabang.length ? "Pilih cabang dahulu..." : loadingCustomerOptions ? "Memuat Data..." : "Pilih customer..."}
                noOptionsMessage={() => loadingCustomerOptions ? "Memuat data..." : "Tidak ada data"}
              />
            </div>
            <div className="min-w-0">
              <label className="mb-1.5 block text-xs font-bold text-slate-600">Produk</label>
              <Select
                maxMenuHeight={240} isMulti closeMenuOnSelect={false} hideSelectedOptions={false} isClearable
                isDisabled={!filter.principal.length} options={productOptions}
                value={productOptions.filter((option) => (filter.produk || []).some((value) => String(value) === String(option.value)))}
                onChange={(selected) => handleFilterChange('produk', selected || [])}
                components={dashboardFilterSelectComponents} styles={dashboardFilterSelectStyles}
                placeholder="Pilih produk..." noOptionsMessage={() => "Tidak ada data"}
              />
            </div>
            <div className="min-w-0 sm:col-span-2">
              <label className="mb-1.5 block text-xs font-bold text-slate-600">Periode Tanggal</label>
              <div className="flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 focus-within:border-blue-500 focus-within:bg-white">
                <FaCalendarAlt className="shrink-0 text-blue-600" size={13} />
                <input
                  type="date" value={filter.tanggalMulai || ''} max={filter.tanggalAkhir || undefined}
                  onChange={(e) => setFilter((prev) => ({ ...prev, tanggalMulai: e.target.value }))}
                  className="h-full min-w-0 flex-1 bg-transparent text-xs text-slate-700 outline-none"
                  aria-label="Tanggal mulai"
                />
                <span className="text-slate-300">s/d</span>
                <input
                  type="date" value={filter.tanggalAkhir || ''} min={filter.tanggalMulai || undefined}
                  onChange={(e) => setFilter((prev) => ({ ...prev, tanggalAkhir: e.target.value }))}
                  className="h-full min-w-0 flex-1 bg-transparent text-xs text-slate-700 outline-none"
                  aria-label="Tanggal akhir"
                />
              </div>
            </div>
            <div className="flex items-end justify-end gap-2 sm:col-span-2 xl:col-span-1">
              <button type="button" onClick={resetFilter} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl px-4 text-xs font-bold text-slate-500 transition hover:bg-slate-100">
                <FaSyncAlt size={11} /> Reset
              </button>
              <button type="button" onClick={applyFilter} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#1264c5] px-5 text-xs font-extrabold text-white shadow-md shadow-blue-200 transition hover:bg-[#0c4f9e]">
                <FaFilter size={11} /> Terapkan
              </button>
            </div>
          </div>

          {/* RINGKASAN FILTER AKTIF */}
          <div className="mx-4 mb-4 rounded-xl border border-blue-200 bg-blue-50/80 px-4 py-3">
            <div className="mb-2 flex items-center gap-2">
              <FaFilter className="text-blue-700" size={12} />
              <span className="text-xs font-extrabold text-blue-900">Filter aktif</span>
              <span className="text-[10px] font-medium text-blue-700">Data yang sedang ditampilkan</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {appliedFilter.cabang.length > 0 && (
                <span className="rounded-full border border-blue-200 bg-white px-3 py-1.5 text-xs font-semibold text-blue-800">
                  Cabang: {getSelectedFilterLabels(apiCabangOptions, appliedFilter.cabang)}
                </span>
              )}

              {appliedFilter.principal.length > 0 && (
                <span className="rounded-full border border-indigo-200 bg-white px-3 py-1.5 text-xs font-semibold text-indigo-800">
                  Principal: {getSelectedFilterLabels(apiPrincipalOptions, appliedFilter.principal)}
                </span>
              )}

              {appliedFilter.channel.length > 0 && (
                <span className="rounded-full border border-orange-200 bg-white px-3 py-1.5 text-xs font-semibold text-orange-800">
                  Channel: {getSelectedFilterLabels(apiChannelOptions, appliedFilter.channel)}
                </span>
              )}

              {appliedFilter.customer.length > 0 && (
                <span className="max-w-full truncate rounded-full border border-emerald-200 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-800">
                  Customer: {getSelectedFilterLabels(apiCustomerOptions, appliedFilter.customer)}
                </span>
              )}

              {appliedFilter.produk.length > 0 && (
                <span className="max-w-full truncate rounded-full border border-cyan-200 bg-white px-3 py-1.5 text-xs font-semibold text-cyan-800">
                  Produk: {getSelectedFilterLabels(apiProductOptions, appliedFilter.produk)}
                </span>
              )}

              <span className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700">
                Periode: {formatDate(appliedFilter.tanggalMulai)} - {formatDate(appliedFilter.tanggalAkhir)}
              </span>

              {!appliedFilter.cabang.length && !appliedFilter.principal.length &&
                !appliedFilter.channel.length && !appliedFilter.customer.length &&
                !appliedFilter.produk.length && (
                  <span className="text-xs font-medium text-slate-600">
                    Tidak ada filter dimensi; menampilkan semua data pada periode tersebut.
                  </span>
                )}
            </div>
          </div>
        </section>

        {/* KPI CARDS - STYLE MENGIKUTI REFERENSI */}
        <section className="relative grid grid-cols-2 gap-3 sm:grid-cols-3 2xl:grid-cols-6">
          {[
            {
              title: 'Total Penjualan',
              value: formatShortRupiah(summary.totalPenjualan),
              icon: <FaMoneyBillWave />,
              accent: '#2478df',
              tint: '#eaf3ff',
              note: 'Periode terpilih',
            },
            {
              title: 'Total Piutang',
              value: formatShortRupiah(summary.totalPiutang),
              icon: <FaFileInvoiceDollar />,
              accent: '#12a99a',
              tint: '#e8faf6',
              note: 'Periode terpilih',
            },
            {
              title: 'Collection',
              value: formatShortRupiah(summary.totalCollection),
              icon: <FaCheckCircle />,
              accent: '#13ad91',
              tint: '#e7faf4',
              note: `${collectionRatio.toFixed(1).replace('.', ',')}% dari total piutang`,
            },
            {
              title: 'Saldo Piutang',
              value: formatShortRupiah(summary.saldoPiutang),
              icon: <FaMoneyBillWave />,
              accent: '#f19a32',
              tint: '#fff4e5',
              note: `${outstandingRatio.toFixed(1).replace('.', ',')}% dari total piutang`,
            },
            {
              title: 'Jumlah Invoice',
              value: formatNumber(summary.jumlahInvoice),
              icon: <FaClipboardList />,
              accent: '#7056d8',
              tint: '#f1edff',
              note: 'Periode terpilih',
            },
            {
              title: 'Invoice Outstanding',
              value: formatNumber(summary.invoiceOutstanding),
              icon: <FaClock />,
              accent: '#ee9638',
              tint: '#fff3e4',
              note: 'Invoice dengan saldo tersisa',
            },
          ].map((item, index) => (
            <div
              key={item.title}
              className="group relative isolate min-h-[112px] min-w-0 overflow-hidden rounded-[17px] border border-[#dce7f5] bg-white px-3.5 pb-3 pt-3 shadow-[0_3px_12px_rgba(18,55,100,0.07)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_7px_18px_rgba(18,55,100,0.12)] sm:min-h-[116px] sm:px-4"
            >
              <div className="relative z-10 flex items-start gap-2.5">
                <div
                  className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[15px] shadow-sm sm:h-10 sm:w-10 sm:text-base"
                  style={{ color: item.accent, backgroundColor: item.tint, boxShadow: `0 3px 12px ${item.accent}20` }}
                >
                  {item.icon}
                </div>
                <div className="min-w-0 flex-1 pt-0.5">
                  <p className="truncate text-[10px] font-medium leading-4 text-[#53647c] sm:text-[11px]">
                    {item.title}
                  </p>
                  <p className="mt-0.5 truncate text-[17px] font-extrabold leading-tight tracking-[-0.035em] text-[#142f55] sm:text-[19px]">
                    {item.value}
                  </p>
                  <p className="mt-1 flex min-w-0 items-center gap-1 truncate text-[9px] font-semibold leading-3 sm:text-[10px]" style={{ color: item.accent }}>
                    {index === 2 || index === 3 ? (
                      <FaArrowUp className="shrink-0 text-[8px]" />
                    ) : (
                      <span className="inline-block h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: item.accent }} />
                    )}
                    <span className="truncate">{item.note}</span>
                  </p>
                </div>
              </div>

              {/* Gelombang dekoratif seperti mini trend pada referensi.
                  Ini elemen visual, bukan data historis/dummy chart. */}
              <svg
                className="pointer-events-none absolute bottom-0 left-0 h-[31px] w-full opacity-90"
                viewBox="0 0 260 42"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id={`kpi-wave-${index}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={item.accent} stopOpacity="0.22" />
                    <stop offset="100%" stopColor={item.accent} stopOpacity="0.015" />
                  </linearGradient>
                </defs>
                <path
                  d="M0 29 C18 27 21 20 39 24 S65 33 82 25 S105 17 122 23 S145 31 162 20 S188 18 203 22 S232 9 260 13 L260 42 L0 42 Z"
                  fill={`url(#kpi-wave-${index})`}
                />
                <path
                  d="M0 29 C18 27 21 20 39 24 S65 33 82 25 S105 17 122 23 S145 31 162 20 S188 18 203 22 S232 9 260 13"
                  fill="none"
                  stroke={item.accent}
                  strokeWidth="1.6"
                  strokeOpacity="0.62"
                />
              </svg>
            </div>
          ))}
          <DashboardCardLoading loading={cardLoading.salesSummary} />
        </section>

        {/* BARIS UTAMA: STATUS AGING, TREND, OUTSTANDING CHANNEL */}
        <section className="grid grid-cols-1 gap-4 xl:grid-cols-12">
          <div className={`${chartCardClass} xl:col-span-3`}>
            <DashboardCardLoading loading={cardLoading.saldoJatuhTempo || cardLoading.agingPiutang} />
            <div className="mb-3 flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600"><FaClock /></span>
              <div><h2 className={chartTitleClass}>Status &amp; Aging Piutang</h2><p className={chartSubtitleClass}>Komposisi saldo berdasarkan jatuh tempo</p></div>
            </div>
            <div className="w-full overflow-x-auto overscroll-x-contain">
              <div className="flex min-h-[220px] min-w-[350px] items-center justify-center gap-3">
              <div className="relative h-[190px] w-[190px] shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={statusJtoChartRows} dataKey="value" nameKey="name" innerRadius={58} outerRadius={84} paddingAngle={2} stroke="white" strokeWidth={2}>
                      {statusJtoChartRows.map((entry, index) => <Cell key={entry.name} fill={['#2477df', '#83b3f2', '#f59e0b'][index % 3]} />)}
                    </Pie>
                    <Tooltip formatter={(value) => formatRupiah(value)} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-[9px] font-bold uppercase tracking-wide text-slate-400">Total Saldo</span>
                  <span className="text-base font-extrabold text-[#16345e]">{formatShortRupiah(totalStatusOutstanding)}</span>
                </div>
              </div>
              <div className="w-full space-y-3">
                {[
                  { name: 'Belum JTO', value: saldoJatuhTempoData.find((x) => /belum/i.test(x.name))?.value || 0, color: '#2477df' },
                  { name: 'Segera JTO', value: saldoJatuhTempoData.find((x) => /segera/i.test(x.name))?.value || 0, color: '#83b3f2' },
                  { name: 'Sudah JTO', value: saldoJatuhTempoData.find((x) => /sudah/i.test(x.name))?.value || 0, color: '#f05b45' },
                ].map((item) => (
                  <div key={item.name} className="flex items-center justify-between gap-2 text-[11px]">
                    <div className="flex min-w-0 items-center gap-2"><span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: item.color }} /><span className="truncate text-slate-600">{item.name}</span></div>
                    <strong className="whitespace-nowrap text-[#17345d]">{formatShortRupiah(item.value)}</strong>
                  </div>
                ))}
                <div className="border-t border-slate-100 pt-2 text-[10px] text-slate-400">Aging piutang: {agingChartRows.length} kelompok tersedia</div>
              </div>
              </div>
            </div>
          </div>

          <div className={`${chartCardClass} xl:col-span-6`}>
            <DashboardCardLoading loading={cardLoading.trend || cardLoading.trendPencairan} />
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600"><FaChartLine /></span>
                <div><h2 className={chartTitleClass}>Tren Piutang &amp; Collection</h2><p className={chartSubtitleClass}>Pergerakan saldo piutang dan pencairan berdasarkan periode</p></div>
              </div>
              <span className="rounded-full bg-blue-50 px-3 py-1 text-[9px] font-bold text-blue-700">Periode terpilih</span>
            </div>
            <div className="h-[245px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={trendDashboardData} margin={{ top: 18, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid stroke="#eaf0f8" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 9, fill: '#94a3b8' }} axisLine={false} tickLine={false} tickFormatter={(value) => formatShortRupiah(value).replace('Rp ', '')} />
                  <Tooltip formatter={(value, name) => [formatRupiah(value), name]} />
                  <Legend wrapperStyle={{ fontSize: 10 }} />
                  <Bar dataKey="saldoPiutang" name="Piutang" fill="#2878df" radius={[5, 5, 0, 0]} barSize={28} />
                  <Line dataKey="collection" name="Collection" type="monotone" stroke="#f29a38" strokeWidth={2.5} dot={{ r: 4, fill: '#f29a38', stroke: '#fff', strokeWidth: 2 }} activeDot={{ r: 6 }} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
            {trendDashboardData.length === 0 && <p className="mt-1 text-center text-[10px] text-slate-400">Belum ada data tren untuk periode ini</p>}
          </div>

          <div className={`${chartCardClass} xl:col-span-3`}>
            <DashboardCardLoading loading={cardLoading.outstandingChannel} />
            <div className="mb-3 flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600"><FaChartPie /></span>
              <div><h2 className={chartTitleClass}>Outstanding per Channel</h2><p className={chartSubtitleClass}>Distribusi saldo per channel</p></div>
            </div>
            <div className="w-full overflow-x-auto overscroll-x-contain">
              <div className="flex min-h-[220px] min-w-[350px] items-center justify-center gap-2">
              <div className="relative h-[190px] w-[180px] shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={channelDonutRows} dataKey="value" nameKey="name" innerRadius={55} outerRadius={82} paddingAngle={2} stroke="white" strokeWidth={2}>
                      {channelDonutRows.map((entry, index) => <Cell key={entry.name} fill={['#1765c1', '#8db8ed', '#f49a38', '#647b9c', '#d7e0eb'][index % 5]} />)}
                    </Pie>
                    <Tooltip formatter={(value) => formatRupiah(value)} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-[9px] font-bold uppercase text-slate-400">Total</span>
                  <span className="text-sm font-extrabold text-[#16345e]">{formatShortRupiah(totalChannelOutstanding)}</span>
                </div>
              </div>
              <div className="w-full space-y-2">
                {channelDonutRows.slice(0, 5).map((item, index) => (
                  <div key={item.name} className="flex items-center justify-between gap-2 text-[10px]">
                    <div className="flex min-w-0 items-center gap-1.5"><span className="h-2 w-2 shrink-0 rounded-full" style={{ background: ['#1765c1', '#8db8ed', '#f49a38', '#647b9c', '#d7e0eb'][index % 5] }} /><span className="truncate text-slate-600">{item.name}</span></div>
                    <strong className="whitespace-nowrap text-slate-700">{totalChannelOutstanding > 0 ? ((item.value / totalChannelOutstanding) * 100).toFixed(1).replace('.', ',') : '0,0'}%</strong>
                  </div>
                ))}
                {channelDonutRows.length === 0 && <p className="text-[10px] text-slate-400">Belum ada data channel</p>}
              </div>
              </div>
            </div>
          </div>
        </section>

        {/* BARIS KEDUA: PERINGKAT, PERFORMA, INSIGHT */}
        <section className="grid grid-cols-1 gap-4 xl:grid-cols-12">
          <div className={`${chartCardClass} xl:col-span-5`}>
            <DashboardCardLoading loading={cardLoading.piutangCabang} />
            <div className="mb-4 -mx-4 -mt-4 flex items-center justify-between gap-2 rounded-t-2xl border-b border-blue-300/20 bg-gradient-to-r from-[#174f8f] via-[#12447e] to-[#0d315d] px-4 py-3">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15 text-white ring-1 ring-white/20 shadow-inner"><FaBuilding /></span>
                <div><h2 className="text-sm font-extrabold tracking-tight text-white">Peringkat Cabang</h2><p className="mt-0.5 text-[10px] text-blue-100">Berdasarkan skor kinerja piutang</p></div>
              </div>
            </div>
            <div className="h-[210px] overflow-y-auto overflow-x-hidden pr-1">
              <div className="space-y-3">
              {branchScoreData.map((item, index) => {
                const maxScore = Math.max(...branchScoreData.map((row) => row.score), 1);
                return (
                  <div key={`${item.branch}-${index}`}>
                    <div className="mb-1 flex items-center justify-between gap-2 text-[10px]">
                      <span className="min-w-0 truncate font-semibold text-slate-700"><span className="mr-2 text-slate-400">{index + 1}</span>{item.branch}</span>
                      <strong className="shrink-0 text-slate-700">{formatNumber(item.score)}</strong>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-[#edf2f8]">
                      <div className="h-full rounded-full bg-gradient-to-r from-[#5ba0ee] to-[#1765c1]" style={{ width: `${Math.max(2, (item.score / maxScore) * 100)}%` }} />
                    </div>
                  </div>
                );
              })}
              {branchScoreData.length === 0 && <p className="py-8 text-center text-xs text-slate-400">Data peringkat cabang belum tersedia</p>}
              </div>
            </div>
          </div>

          <div className={`${chartCardClass} xl:col-span-7`}>
            <DashboardCardLoading loading={cardLoading.performaDimension} />
            <div className="mb-3 -mx-4 -mt-4 flex flex-wrap items-center justify-between gap-2 rounded-t-2xl border-b border-blue-300/20 bg-gradient-to-r from-[#174f8f] via-[#12447e] to-[#0d315d] px-4 py-3">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15 text-white ring-1 ring-white/20 shadow-inner"><FaChartBar /></span>
                <div><h2 className="text-sm font-extrabold tracking-tight text-white">Performa Piutang per {currentPerformanceConfig.label}</h2><p className="mt-0.5 text-[10px] text-blue-100">Perbandingan nilai piutang pada dimensi terpilih</p></div>
              </div>
              <select value={performanceDimension} onChange={(e) => setPerformanceDimension(e.target.value)} className="h-8 rounded-lg border border-white/40 bg-white px-2 text-[10px] font-semibold text-slate-700 outline-none focus:border-blue-200">
                {Object.entries(performanceDimensionConfig).map(([key, config]) => <option key={key} value={key}>{config.label}</option>)}
              </select>
            </div>
            <div className="h-[210px] w-full overflow-y-auto overflow-x-hidden pr-1">
              <div style={{ height: `${Math.max(230, Math.min(15, performanceChartData.length) * 38)}px`, minWidth: 0, width: '100%' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={performanceChartData.slice(0, 15)} layout="vertical" margin={{ top: 4, right: 34, left: 8, bottom: 4 }}>
                    <CartesianGrid stroke="#edf2f8" strokeDasharray="3 3" horizontal={false} />
                    <XAxis type="number" hide />
                    <YAxis type="category" dataKey="name" width={100} tick={{ fontSize: 10, fill: '#475569' }} axisLine={false} tickLine={false} />
                    <Tooltip formatter={(value) => formatRupiah(value)} />
                    <Bar dataKey="piutang" name="Piutang" fill="#2678dc" radius={[0, 5, 5, 0]} barSize={17}>
                      <LabelList dataKey="piutang" position="right" formatter={(value) => formatShortRupiah(value)} style={{ fontSize: 9, fill: '#334155', fontWeight: 700 }} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
            {performanceChartData.length === 0 && <p className="text-center text-[10px] text-slate-400">Belum ada data performa</p>}
          </div>

        </section>

        {/* AGING BREAKDOWN DAN COLLECTION BY DIMENSI */}
        <section className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <div className={chartCardClass}>
            <DashboardCardLoading loading={cardLoading.agingPiutang} />
            <div className="mb-3 -mx-4 -mt-4 flex items-center gap-2 rounded-t-2xl border-b border-blue-300/20 bg-gradient-to-r from-[#174f8f] via-[#12447e] to-[#0d315d] px-4 py-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15 text-white ring-1 ring-white/20 shadow-inner"><FaClock /></span>
              <div><h2 className="text-sm font-extrabold tracking-tight text-white">Distribusi Aging Piutang</h2><p className="mt-0.5 text-[10px] text-blue-100">Saldo outstanding menurut kelompok umur piutang</p></div>
            </div>
            <div className="h-[230px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={agingChartRows} layout="vertical" margin={{ top: 4, right: 24, left: 8, bottom: 0 }}>
                  <CartesianGrid stroke="#edf2f8" strokeDasharray="3 3" horizontal={false} />
                  <XAxis type="number" hide />
                  <YAxis type="category" dataKey="name" width={100} tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <Tooltip formatter={(value) => formatRupiah(value)} />
                  <Bar dataKey="value" name="Saldo Aging" fill="#f39a37" radius={[0, 5, 5, 0]} barSize={18}>
                    <LabelList dataKey="value" position="right" formatter={(value) => formatShortRupiah(value)} style={{ fontSize: 9, fill: '#475569', fontWeight: 700 }} />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-2 flex justify-between border-t border-slate-100 pt-2 text-[10px]"><span className="font-semibold text-slate-500">Total Aging</span><strong className="text-[#16345e]">{formatShortRupiah(totalAgingOutstanding)}</strong></div>
          </div>

          <div className={chartCardClass}>
            <DashboardCardLoading loading={cardLoading.collectionDimension} />
            <div className="mb-3 -mx-4 -mt-4 flex flex-wrap items-center justify-between gap-2 rounded-t-2xl border-b border-blue-300/20 bg-gradient-to-r from-[#174f8f] via-[#12447e] to-[#0d315d] px-4 py-3">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15 text-white ring-1 ring-white/20 shadow-inner"><FaMoneyBillWave /></span>
                <div><h2 className="text-sm font-extrabold tracking-tight text-white">Collection per {currentCollectionConfig.label}</h2><p className="mt-0.5 text-[10px] text-blue-100">Dimensi collection dapat diubah</p></div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select value={collectionDimension} onChange={(e) => setCollectionDimension(e.target.value)} className="h-8 rounded-lg border border-white/40 bg-white px-2 text-[10px] font-semibold text-slate-700 outline-none focus:border-blue-200">
                  {Object.entries(collectionDimensionConfig).map(([key, config]) => <option key={key} value={key}>{config.label}</option>)}
                </select>
              </div>
            </div>
            <div className="h-[230px] w-full overflow-y-auto overflow-x-hidden pr-1">
              <div style={{ height: `${Math.max(230, Math.min(15, collectionChartData.length) * 34)}px`, minWidth: 0, width: '100%' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={collectionChartData.slice(0, 15)} layout="vertical" margin={{ top: 4, right: 28, left: 8, bottom: 4 }}>
                    <CartesianGrid stroke="#edf2f8" strokeDasharray="3 3" horizontal={false} />
                    <XAxis type="number" hide />
                    <YAxis type="category" dataKey="name" width={110} tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
                    <Tooltip formatter={(value) => formatRupiah(value)} />
                    <Bar dataKey="collection" name="Collection" fill="#19a88d" radius={[0, 5, 5, 0]} barSize={18}>
                      <LabelList dataKey="collection" position="right" formatter={(value) => formatShortRupiah(value)} style={{ fontSize: 9, fill: '#475569', fontWeight: 700 }} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
            {collectionChartData.length === 0 && <p className="text-center text-[10px] text-slate-400">Belum ada data collection</p>}
          </div>
        </section>

        <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.65fr)_minmax(360px,1fr)] gap-5 mb-5">

          {/* ===============================================
              TABEL CHANNEL
              TBODY SAJA YANG SCROLL
          =============================================== */}

          <div className="relative overflow-hidden rounded-2xl border border-[#d7e4f5] bg-white p-4 shadow-[0_4px_18px_rgba(15,55,105,0.07)] h-[520px] min-h-[420px] flex flex-col">
            <DashboardCardLoading loading={cardLoading.detailChart} />

            <div className="mb-3 -mx-4 -mt-4 flex items-center justify-between flex-shrink-0 rounded-t-2xl border-b border-blue-300/20 bg-gradient-to-r from-[#174f8f] via-[#12447e] to-[#0d315d] px-4 py-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 text-white ring-1 ring-white/20 shadow-inner">
                  <FaBuilding size={16} />
                </div>

                <div>
                  <h3 className="text-sm font-extrabold tracking-tight text-white">
                    Channel
                  </h3>

                  <p className="text-[10px] text-blue-100">
                    Ringkasan piutang berdasarkan channel
                  </p>
                </div>
              </div>
            </div>

            {/* TABLE AREA */}
            <div className="min-h-0 flex overflow-hidden rounded-xl border border-[#dce7f5] bg-slate-50/60">

              {/* 
      Wrapper ini yang mengatur:
      - vertical overflow
      - horizontal overflow
      - tinggi mengikuti sisa card
    */}
              <div className="h-full overflow-auto w-full">

                <table className="w-full min-w-[920px] border-separate border-spacing-0 text-[10px]">

                  {/* =========================
            HEADER
        ========================= */}
                  <thead className="sticky top-0 z-20 bg-slate-50 text-slate-600">

                    <tr>
                      <th
                        rowSpan={2}
                        className="px-3 py-2 text-center border-r border-slate-200 whitespace-nowrap bg-slate-50"
                      >
                        Channel
                      </th>

                      <th
                        rowSpan={2}
                        className="px-3 py-3 text-center font-extrabold tracking-wide text-slate-600 border-r border-b border-slate-200 whitespace-nowrap bg-slate-100"
                      >
                        TOTAL
                      </th>

                      <th
                        rowSpan={2}
                        className="px-3 py-3 text-center font-extrabold tracking-wide text-slate-600 border-r border-b border-slate-200 whitespace-nowrap bg-slate-100"
                      >
                        %
                      </th>

                      <th
                        colSpan={2}
                        className="px-3 py-1 text-center border-r border-slate-200 whitespace-nowrap bg-slate-50"
                      >
                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-blue-100 px-3 py-1 text-blue-800"><span className="h-1.5 w-1.5 rounded-full bg-blue-600" />2026</span>
                      </th>

                      <th
                        colSpan={2}
                        className="px-3 py-1 text-center border-r border-slate-200 whitespace-nowrap bg-slate-50"
                      >
                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-violet-100 px-3 py-1 text-violet-800"><span className="h-1.5 w-1.5 rounded-full bg-violet-600" />2025</span>
                      </th>

                      <th
                        rowSpan={2}
                        className="px-3 py-2 text-center border-r border-slate-200 whitespace-nowrap bg-slate-50"
                      >
                        &lt; 2024
                        <br />
                        SDH JTO
                      </th>

                      <th
                        rowSpan={2}
                        className="px-3 py-2 text-center whitespace-nowrap bg-slate-50"
                      >
                        % SDH
                        <br />
                        JTO
                      </th>
                    </tr>

                    <tr>
                      <th
                        className="px-3 py-2 text-center font-bold text-blue-800 border-r border-b border-blue-100 bg-blue-50 whitespace-nowrap"
                      >
                        BLM JTO
                      </th>

                      <th
                        className="px-3 py-2 text-center font-bold text-rose-700 border-r border-b border-rose-100 bg-rose-50 whitespace-nowrap"
                      >
                        SDH JTO
                      </th>

                      <th
                        className="px-3 py-2 text-center font-bold text-violet-800 border-r border-b border-violet-100 bg-violet-50 whitespace-nowrap"
                      >
                        BLM JTO
                      </th>

                      <th
                        className="px-3 py-2 text-center font-bold text-rose-700 border-r border-b border-rose-100 bg-rose-50 whitespace-nowrap"
                      >
                        SDH JTO
                      </th>
                    </tr>

                  </thead>


                  {/* =========================
            BODY
        ========================= */}
                  <tbody className="divide-y divide-slate-100">

                    {channelTableRows.map((row) => {

                      return (
                        <tr
                          key={row.channel}
                          className="group transition-colors hover:bg-blue-50/70"
                        >
                          <td className="sticky left-0 z-[1] border-r border-slate-100 bg-white px-3 py-3 font-semibold whitespace-nowrap group-hover:bg-blue-50/70">
                            <div className="flex items-center gap-2.5">
                              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-100 to-indigo-100 text-blue-700 shadow-sm">
                                {String(row.channel).toLowerCase().includes('online') ? <FaHospital size={12} /> :
                                  String(row.channel).toLowerCase().includes('market') ? <FaBox size={12} /> :
                                  String(row.channel).toLowerCase().includes('direct') ? <FaUsers size={12} /> :
                                  String(row.channel).toLowerCase().includes('corporate') ? <FaBuilding size={12} /> :
                                  <FaFolderOpen size={12} />}
                              </span>
                              <span className="text-[10px] font-bold text-slate-700">{row.channel}</span>
                            </div>
                          </td>

                          <td className="border-r border-slate-100 px-3 py-3 text-right whitespace-nowrap">
                            <span className="text-[10px] font-extrabold tabular-nums text-slate-800">{formatNumber(row.total)}</span>
                          </td>

                          <td className="border-r border-slate-100 px-3 py-3 text-right whitespace-nowrap">
                            <div className="flex min-w-[66px] flex-col items-end gap-1">
                              <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[9px] font-extrabold text-blue-700">{row.percentage.toFixed(1)}%</span>
                              <span className="h-1 w-14 overflow-hidden rounded-full bg-slate-100">
                                <span className="block h-full rounded-full bg-gradient-to-r from-blue-500 to-indigo-500" style={{ width: `${Math.max(0, Math.min(100, row.percentage))}%` }} />
                              </span>
                            </div>
                          </td>

                          <td className="border-r border-slate-100 bg-sky-50/30 px-3 py-3 text-right text-[10px] font-semibold tabular-nums text-slate-700 whitespace-nowrap">
                            {formatNumber(row.blmJto2026)}
                          </td>

                          <td className="border-r border-slate-100 bg-rose-50/30 px-3 py-3 text-right text-[10px] font-bold tabular-nums text-rose-600 whitespace-nowrap">
                            {row.sdhJto2026 > 0 ? `(${formatNumber(row.sdhJto2026)})` : <span className="text-slate-300">—</span>}
                          </td>

                          <td className="border-r border-slate-100 bg-indigo-50/20 px-3 py-3 text-right text-[10px] font-semibold tabular-nums text-slate-700 whitespace-nowrap">
                            {formatNumber(row.blmJto2025)}
                          </td>

                          <td className="border-r border-slate-100 bg-rose-50/20 px-3 py-3 text-right text-[10px] font-bold tabular-nums text-rose-600 whitespace-nowrap">
                            {row.sdhJto2025 > 0 ? `(${formatNumber(row.sdhJto2025)})` : <span className="text-slate-300">—</span>}
                          </td>

                          <td className="border-r border-slate-100 px-3 py-3 text-right text-[10px] font-semibold tabular-nums text-slate-700 whitespace-nowrap">
                            {formatNumber(row.sdhJtoBefore2025)}
                          </td>

                          <td className="px-3 py-3 text-right whitespace-nowrap">
                            <span className={`rounded-full px-2 py-1 text-[9px] font-extrabold tabular-nums ${row.percentageSdhJto >= 75 ? 'bg-rose-100 text-rose-700' : row.percentageSdhJto >= 40 ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>
                              {row.percentageSdhJto.toFixed(1)}%
                            </span>
                          </td>
                        </tr>
                      );
                    })}

                  </tbody>


                  {/* =========================
            TOTAL FOOTER
        ========================= */}
                  <tfoot className="sticky bottom-0 z-30">

                    {channelSummaryData
                      .filter((row) => row.channel === 'TOTAL')
                      .map((row) => (

                        <tr
                          key={row.channel}
                          className="font-bold bg-gradient-to-r from-blue-100 via-indigo-50 to-sky-50 border-t-2 border-blue-200"
                        >

                          <td className="px-3 py-2 font-extrabold whitespace-nowrap border-r border-blue-100 text-blue-900">
                            {row.channel}
                          </td>

                          <td className="px-3 py-2 text-right font-extrabold whitespace-nowrap border-r border-blue-100 text-blue-900">
                            {formatNumber(row.total)}
                          </td>

                          <td className="px-3 py-2 text-right font-extrabold whitespace-nowrap border-r border-blue-100 text-blue-900">
                            {row.percentage.toFixed(1)}%
                          </td>

                          <td className="px-3 py-2 text-right font-extrabold whitespace-nowrap border-r border-blue-100 text-blue-900">
                            {formatNumber(row.blmJto2026)}
                          </td>

                          <td className="px-3 py-2 text-right font-extrabold whitespace-nowrap text-red-600 border-r border-blue-100">
                            {row.sdhJto2026 > 0
                              ? `(${formatNumber(row.sdhJto2026)})`
                              : '-'}
                          </td>

                          <td className="px-3 py-2 text-right font-extrabold whitespace-nowrap border-r border-blue-100 text-blue-900">
                            {formatNumber(row.blmJto2025)}
                          </td>

                          <td className="px-3 py-2 text-right font-extrabold whitespace-nowrap text-red-600 border-r border-blue-100">
                            {row.sdhJto2025 > 0
                              ? `(${formatNumber(row.sdhJto2025)})`
                              : '-'}
                          </td>

                          <td className="px-3 py-2 text-right font-extrabold whitespace-nowrap border-r border-blue-100 text-blue-900">
                            {formatNumber(row.sdhJtoBefore2025)}
                          </td>

                          <td className="px-3 py-2 text-right font-extrabold whitespace-nowrap text-blue-900">
                            {row.percentageSdhJto.toFixed(1)}%
                          </td>

                        </tr>

                      ))}

                  </tfoot>

                </table>

              </div>

            </div>

          </div>


          {/* ===============================================
              TOP PIUTANG JATUH TEMPO BERDASARKAN CHANNEL
          =============================================== */}

          <div className="
            relative
            overflow-hidden
            rounded-2xl
            border
            border-[#d7e4f5]
            bg-white
            shadow-[0_4px_18px_rgba(15,55,105,0.07)]
            h-[520px]
            flex
            flex-col
          ">
            <DashboardCardLoading loading={cardLoading.piutangCabang} />

            <div className="flex items-center gap-3 border-b border-blue-300/20 bg-gradient-to-r from-[#174f8f] via-[#12447e] to-[#0d315d] px-4 py-3 flex-shrink-0">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 text-white ring-1 ring-white/20 shadow-inner">
                <FaExclamationTriangle size={16} />
              </div>
              <div>
                <h3 className="text-sm font-extrabold tracking-tight text-white">Top Piutang Jatuh Tempo</h3>
                <p className="text-[10px] text-blue-100">Berdasarkan Channel · Rp Ribu</p>
              </div>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden">
              {topJatuhTempoChannelData?.length > 0 &&
                topJatuhTempoChannelData.some(
                  (group) => group.rows?.length > 0
                ) ? (
                topJatuhTempoChannelData.map((group) => (
                  <div key={group.label} className="border-b border-slate-100 pb-3 last:border-b-0">
                    <div className="mx-3 my-3 flex items-center justify-between gap-3 rounded-2xl border border-rose-100 bg-gradient-to-r from-rose-50 via-orange-50 to-white px-3 py-3 shadow-sm">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500 to-orange-400 text-white shadow-md shadow-rose-100">
                          <FaExclamationTriangle size={14} />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-[9px] font-bold uppercase tracking-wider text-rose-500">{group.label}</p>
                          <p className="text-[10px] font-semibold text-slate-500">Total overdue</p>
                          <p className="text-sm font-extrabold tracking-tight text-rose-700">Rp {formatNumber(group.total / 1000)} <span className="text-[9px] font-semibold text-rose-500">ribu</span></p>
                        </div>
                      </div>
                      <span className="shrink-0 rounded-full bg-white px-2.5 py-1 text-[9px] font-extrabold text-rose-600 ring-1 ring-rose-100 shadow-sm">TOP 10</span>
                    </div>

                    {/* Header */}
                    <div className="
          grid
          grid-cols-[minmax(0,1fr)_48px_75px_60px]
          bg-slate-50
          text-slate-500
          text-[9px]
          font-extrabold
          uppercase
          tracking-wide
          px-3
          py-2
          gap-1
          sticky
          top-0
          z-10
        ">
                      <div>{group.label} (TOP 10 Terbesar)</div>
                      <div className="text-center">Tahun</div>
                      <div className="text-right">Rp Ribu</div>
                      <div className="text-right">Aging</div>
                    </div>

                    {group.rows.map((row, index) => {
                      const critical = row.aging > 360;

                      return (
                        <div
                          key={`${group.label}-${row.customer}-${index}`}
                          className={`
                grid
                grid-cols-[minmax(0,1fr)_48px_75px_60px]
                px-3
                py-2.5
                gap-1
                text-[9px]
                border-b
                border-slate-100
                items-center
                ${index % 2 === 0 ? 'bg-white' : 'bg-slate-50/70'}
                hover:bg-rose-50/50
                transition-colors
              `}
                        >
                          <div className="flex min-w-0 items-center gap-2.5" title={row.customer}>
                            <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[9px] font-extrabold ${index < 3 ? 'bg-amber-100 text-amber-700 ring-1 ring-amber-200' : 'bg-slate-100 text-slate-500'}`}>
                              {index + 1}
                            </span>
                            <span className={`truncate font-bold ${critical ? 'text-rose-700' : 'text-slate-700'}`}>
                              {row.customer}
                            </span>
                          </div>

                          <div
                            className={`
                  text-center
                  ${critical ? 'text-red-600 font-bold' : 'text-gray-600'}
                `}
                          >
                            <span className="inline-flex rounded-md bg-slate-100 px-1.5 py-1 text-[8px] font-bold text-slate-600">{row.tahun}</span>
                          </div>

                          <div
                            className={`
                  text-right
                  font-extrabold tabular-nums
                  ${critical ? 'text-rose-700' : 'text-slate-700'}
                `}
                          >
                            {formatNumber(row.value / 1000)}
                          </div>

                          <div
                            className={`
                  text-right
                  ${critical ? 'text-red-600 font-bold' : 'text-gray-600'}
                `}
                          >
                            <span className={`inline-flex min-w-[54px] justify-center rounded-full px-2 py-1 text-[8px] font-extrabold ${critical ? 'bg-rose-100 text-rose-700 ring-1 ring-rose-200' : row.aging > 180 ? 'bg-amber-100 text-amber-700' : 'bg-emerald-50 text-emerald-700'}`}>
                              {critical ? '>360 hari' : `${row.aging} hari`}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ))
              ) : (
                <div className="flex h-full min-h-[250px] flex-col items-center justify-center gap-2 text-gray-400">
                  <FaFolderOpen size={42} className="text-gray-300" />
                  <span className="text-xs font-semibold">
                    Tidak Ada Data
                  </span>
                </div>
              )}
            </div>
          </div>


        </div>




                {/* DETAIL TABLE TETAP TERSEDIA DI BAGIAN BAWAH */}
        {/* =================================================
            TOP PIUTANG BY PRINCIPAL & COLLECTIONS BY METODE PEMBAYARAN
        ================================================= */}
        <div className="mb-5 grid grid-cols-1 items-stretch gap-5 lg:grid-cols-2">

          {/* TOP PIUTANG BY PRINCIPAL */}
          <section className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center gap-3 bg-gradient-to-r from-[#123f73] to-[#1d5b9b] px-4 py-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 text-white">
                <FaFileInvoiceDollar size={17} />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-white">Top Piutang By Principal</h3>
                <p className="mt-0.5 text-[10px] text-blue-100">Principal dengan saldo piutang terbesar</p>
              </div>
              <span className="ml-auto rounded-full bg-white/15 px-2.5 py-1 text-[9px] font-bold text-white">TOP 10</span>
            </div>

            <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-blue-50/50 px-4 py-3">
              <div>
                <p className="text-[9px] font-semibold uppercase tracking-wider text-slate-400">Total Piutang Top 10</p>
                <p className="mt-1 text-lg font-extrabold text-slate-800">
                  {formatShortRupiah(topPiutangPrincipalData.reduce((total, item) => total + item.value, 0))}
                </p>
              </div>
              <div className="rounded-xl border border-blue-100 bg-white px-3 py-2 text-right">
                <p className="text-[9px] text-slate-400">Principal</p>
                <p className="text-sm font-bold text-blue-700">{topPiutangPrincipalData.length}</p>
              </div>
            </div>

            <div className="max-h-[370px] min-h-[280px] flex-1 space-y-2.5 overflow-y-auto p-4">
              {cardLoading.topPiutangPrincipal ? (
                <div className="flex h-full min-h-[240px] items-center justify-center text-xs font-medium text-slate-400">
                  <span className="mr-2 h-5 w-5 animate-spin rounded-full border-2 border-blue-100 border-t-blue-600" />
                  Memuat data principal...
                </div>
              ) : topPiutangPrincipalData.length > 0 ? (
                topPiutangPrincipalData.map((item, index) => {
                  const maxValue = Math.max(...topPiutangPrincipalData.map((row) => row.value), 0);
                  const barWidth = maxValue > 0 ? (item.value / maxValue) * 100 : 0;
                  const share = item.percentage > 0
                    ? item.percentage
                    : (() => {
                        const total = topPiutangPrincipalData.reduce((sum, row) => sum + row.value, 0);
                        return total > 0 ? (item.value / total) * 100 : 0;
                      })();

                  return (
                    <div key={`${item.name}-${index}`} className="rounded-xl border border-slate-100 p-3 transition hover:border-blue-200 hover:bg-blue-50/40">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[10px] font-extrabold ${
                            index === 0 ? 'bg-amber-100 text-amber-700' :
                            index === 1 ? 'bg-slate-200 text-slate-700' :
                            index === 2 ? 'bg-orange-100 text-orange-700' :
                            'bg-blue-50 text-blue-700'
                          }`}>{index + 1}</span>
                          <div className="min-w-0">
                            <p className="truncate text-[11px] font-bold text-slate-700" title={item.name}>{item.name}</p>
                            <p className="mt-0.5 text-[9px] text-slate-400">{share.toFixed(1)}% dari total</p>
                          </div>
                        </div>
                        <p className="shrink-0 text-right text-[11px] font-extrabold tabular-nums text-slate-800">{formatShortRupiah(item.value)}</p>
                      </div>
                      <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                        <div className="h-full rounded-full bg-gradient-to-r from-blue-500 to-indigo-500 transition-all" style={{ width: `${Math.max(0, Math.min(100, barWidth))}%` }} />
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="flex min-h-[240px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 text-center">
                  <FaBuilding className="mb-3 text-2xl text-slate-300" />
                  <p className="text-xs font-semibold text-slate-500">Data principal belum tersedia</p>
                </div>
              )}
            </div>
          </section>

          {/* COLLECTIONS BY METODE PEMBAYARAN */}
          <section className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center gap-3 bg-gradient-to-r from-[#123f73] to-[#1d5b9b] px-4 py-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 text-white">
                <FaMoneyBillWave size={17} />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-white">Collections By Metode Pembayaran</h3>
                <p className="mt-0.5 text-[10px] text-blue-100">Total collection berdasarkan metode pembayaran</p>
              </div>
              <span className="ml-auto rounded-full bg-white/15 px-2.5 py-1 text-[9px] font-bold text-white">COLLECTION</span>
            </div>

            <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-emerald-50/50 px-4 py-3">
              <div>
                <p className="text-[9px] font-semibold uppercase tracking-wider text-slate-400">Total Collection</p>
                <p className="mt-1 text-lg font-extrabold text-emerald-700">
                  {formatShortRupiah(collectionByMetodeData.reduce((total, item) => total + item.collection, 0))}
                </p>
              </div>
              <div className="rounded-xl border border-emerald-100 bg-white px-3 py-2 text-right">
                <p className="text-[9px] text-slate-400">Metode</p>
                <p className="text-sm font-bold text-emerald-700">{collectionByMetodeData.length}</p>
              </div>
            </div>

            <div className="h-[370px] min-h-[300px] flex-1 p-3 sm:p-4">
              {collectionByMetodeLoading ? (
                <div className="flex h-full flex-col items-center justify-center rounded-xl border border-dashed border-emerald-100 bg-emerald-50/40">
                  <span className="h-7 w-7 animate-spin rounded-full border-[3px] border-emerald-100 border-t-emerald-600" />
                  <p className="mt-3 text-xs font-semibold text-slate-500">Memuat data collection...</p>
                </div>
              ) : collectionByMetodeData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={collectionByMetodeData} margin={{ top: 24, right: 12, left: 4, bottom: 42 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e8eef5" />
                    <XAxis
                      dataKey="name"
                      interval={0}
                      angle={-18}
                      textAnchor="end"
                      height={62}
                      tick={{ fontSize: 9, fill: '#64748b', fontWeight: 600 }}
                      axisLine={{ stroke: '#dbe4ef' }}
                      tickLine={false}
                    />
                    <YAxis tick={{ fontSize: 9, fill: '#94a3b8' }} axisLine={false} tickLine={false} tickFormatter={formatShortRupiah} width={62} />
                    <Tooltip content={<CustomTooltip />} formatter={(value) => [formatRupiah(value), 'Collection']} cursor={{ fill: '#ecfdf5', opacity: 0.7 }} />
                    <Bar dataKey="collection" name="Collection" radius={[8, 8, 0, 0]} maxBarSize={58}>
                      {collectionByMetodeData.map((entry, index) => (
                        <Cell key={`metode-${entry.name}-${index}`} fill={['#0f9f78', '#2563eb', '#8b5cf6', '#f59e0b', '#06b6d4', '#f43f5e'][index % 6]} />
                      ))}
                      <LabelList dataKey="collection" position="top" formatter={formatShortRupiah} style={{ fontSize: 8, fill: '#475569', fontWeight: 700 }} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 text-center">
                  <FaMoneyBillWave className="mb-3 text-2xl text-slate-300" />
                  <p className="text-xs font-semibold text-slate-500">Data collection belum tersedia</p>
                </div>
              )}
            </div>
          </section>

        </div>

        <DetailPiutangTable
          data={detailRows}
          page={detailPage}
          pageSize={detailPageSize}
          total={detailTotal}
          totalPages={detailTotalPages}
          summary={detailSummary}
          loading={detailLoading}
          onPageChange={setDetailPage}
          onPageSizeChange={(size) => { setDetailPageSize(size); setDetailPage(1); }}
        />

        <footer className="flex flex-col items-center justify-between gap-2 rounded-xl border border-[#dce7f5] bg-white px-4 py-3 text-[10px] text-slate-400 sm:flex-row">
          <span><strong className="text-blue-700">KFCOLLS</strong> · Sales &amp; Account Receivable Dashboard</span>
          <span>Periode data: {formatDate(appliedFilter.tanggalMulai)} – {formatDate(appliedFilter.tanggalAkhir)}</span>
        </footer>
      </div>

      {/* Task Aktif hanya dirender untuk role 03, 04, dan 07. */}
      <TaskAktif loginAccess={loginAccess} defaultOpen />
    </div>
  );

};


export default Dashboard;