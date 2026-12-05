from datetime import date

from backend.schemas import BaselineSku, HistoricalInvoice, LedgerResponse

SHOP_NAME = "Shree Ganesh Kirana & General Stores, Baner"
SHOP_CITY = "Pune"

BASELINE_SKUS: tuple[BaselineSku, ...] = (
    BaselineSku(
        canonical_sku_id="sunflower_oil_1l",
        display_name="Fortune Sunflower Oil 1L",
        aliases=["Surya Tel", "Fortune Oil 1L", "Sunflower Oil 1L", "Tel 1L", "Fortune Tel"],
        unit="1L",
        baseline_unit_price_inr=135.0,
        category="oil_ghee",
    ),
    BaselineSku(
        canonical_sku_id="toor_dal_1kg",
        display_name="Toor Dal 1kg",
        aliases=["Tur Dal", "Toor Dal", "Arhar Dal", "Turichi Dal 1kg", "Dal 1kg"],
        unit="1kg",
        baseline_unit_price_inr=142.0,
        category="pulses_grains",
    ),
    BaselineSku(
        canonical_sku_id="indrayani_rice_1kg",
        display_name="Indrayani Rice 1kg",
        aliases=["Indrayani Tandul", "Indrayani Rice", "Tandul 1kg", "Pune Rice 1kg"],
        unit="1kg",
        baseline_unit_price_inr=68.0,
        category="pulses_grains",
    ),
    BaselineSku(
        canonical_sku_id="amul_butter_500g",
        display_name="Amul Butter 500g",
        aliases=["Amul Makhan 500g", "Amul Butter", "Butter 500g"],
        unit="500g",
        baseline_unit_price_inr=265.0,
        category="dairy_perishable",
    ),
    BaselineSku(
        canonical_sku_id="chitale_milk_1l",
        display_name="Chitale Full Cream Milk 1L",
        aliases=["Chitale Dudh 1L", "Chitale Milk 1L", "Full Cream Milk 1L", "Dudh 1L"],
        unit="1L",
        baseline_unit_price_inr=68.0,
        category="dairy_perishable",
    ),
    BaselineSku(
        canonical_sku_id="sugar_1kg",
        display_name="Sugar 1kg",
        aliases=["Sakhar 1kg", "Chini 1kg", "Loose Sugar 1kg", "Sugar"],
        unit="1kg",
        baseline_unit_price_inr=42.0,
        category="pulses_grains",
    ),
    BaselineSku(
        canonical_sku_id="besan_1kg",
        display_name="Besan 1kg",
        aliases=["Chana Besan 1kg", "Harbhara Peeth", "Besan", "Gram Flour 1kg"],
        unit="1kg",
        baseline_unit_price_inr=92.0,
        category="pulses_grains",
    ),
    BaselineSku(
        canonical_sku_id="fresh_paneer_1kg",
        display_name="Fresh Paneer 1kg",
        aliases=["Paneer 1kg", "Malai Paneer", "Chitale Paneer 1kg", "Loose Paneer"],
        unit="1kg",
        baseline_unit_price_inr=340.0,
        category="dairy_perishable",
    ),
    BaselineSku(
        canonical_sku_id="tea_powder_500g",
        display_name="Tea Powder 500g",
        aliases=["Chaha Patti 500g", "Wagh Bakri 500g", "Society Tea 500g", "Chai Patti"],
        unit="500g",
        baseline_unit_price_inr=215.0,
        category="packaged_fmcg",
    ),
    BaselineSku(
        canonical_sku_id="chakki_atta_10kg",
        display_name="Chakki Atta 10kg",
        aliases=["Aashirvaad Atta 10kg", "Gahu Peeth 10kg", "Atta 10kg", "Wheat Flour 10kg"],
        unit="10kg",
        baseline_unit_price_inr=385.0,
        category="pulses_grains",
    ),
    BaselineSku(
        canonical_sku_id="dahi_curd_500g",
        display_name="Chitale Dahi 500g",
        aliases=["Dahi 500g", "Curd 500g", "Chitale Curd 500g", "Fresh Dahi"],
        unit="500g",
        baseline_unit_price_inr=48.0,
        category="dairy_perishable",
    ),
    BaselineSku(
        canonical_sku_id="poha_1kg",
        display_name="Thick Poha 1kg",
        aliases=["Kande Pohe 1kg", "Jada Poha", "Poha 1kg", "Pohe 1kg"],
        unit="1kg",
        baseline_unit_price_inr=56.0,
        category="pulses_grains",
    ),
    BaselineSku(
        canonical_sku_id="groundnut_oil_1l",
        display_name="Groundnut Oil 1L",
        aliases=["Shengdana Tel 1L", "Singtel 1L", "Peanut Oil 1L"],
        unit="1L",
        baseline_unit_price_inr=178.0,
        category="oil_ghee",
    ),
    BaselineSku(
        canonical_sku_id="parle_g_pack",
        display_name="Parle-G Family Pack",
        aliases=["Parle G 800g", "Parle-G", "Parle Biscuit Pack"],
        unit="pack",
        baseline_unit_price_inr=74.0,
        category="packaged_fmcg",
    ),
)

SEED_HISTORICAL_INVOICES: tuple[HistoricalInvoice, ...] = (
    HistoricalInvoice(
        invoice_id="INV-2026-1201",
        date_iso="2026-12-01",
        supplier_name="Mahalaxmi Wholesale Traders, Market Yard Pune",
        total_inr=9420.0,
        leakage_detected_inr=365.0,
    ),
    HistoricalInvoice(
        invoice_id="INV-2026-1203",
        date_iso="2026-12-03",
        supplier_name="Sahyadri Dairy & Agro Distributors, Wakad",
        total_inr=5840.0,
        leakage_detected_inr=240.0,
    ),
    HistoricalInvoice(
        invoice_id="INV-2026-1204",
        date_iso="2026-12-04",
        supplier_name="Deccan Grain House, Shivajinagar",
        total_inr=11280.0,
        leakage_detected_inr=495.0,
    ),
)


class LedgerStore:
    def __init__(self) -> None:
        self._session_invoices: list[HistoricalInvoice] = []

    def get_baseline_skus(self) -> list[BaselineSku]:
        return list(BASELINE_SKUS)

    def get_ledger_response(self) -> LedgerResponse:
        invoices = [*self._session_invoices, *SEED_HISTORICAL_INVOICES]
        return LedgerResponse(
            shop_name=SHOP_NAME,
            city=SHOP_CITY,
            currency="INR",
            baseline_skus=list(BASELINE_SKUS),
            historical_invoices=invoices,
        )

    def record_analyzed_invoice(
        self,
        supplier_name: str,
        total_inr: float,
        leakage_detected_inr: float,
    ) -> HistoricalInvoice:
        invoice_num = len(self._session_invoices) + 1
        entry = HistoricalInvoice(
            invoice_id=f"LIVE-2026-{invoice_num:03d}",
            date_iso=date.today().isoformat(),
            supplier_name=supplier_name.strip() or "Walk-in Wholesale Supplier",
            total_inr=round(max(0.0, total_inr), 2),
            leakage_detected_inr=round(max(0.0, leakage_detected_inr), 2),
        )
        self._session_invoices.insert(0, entry)
        return entry


ledger_store = LedgerStore()
