import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  applyBillCreateClientSync,
  createClient,
  normalizeGstNumber,
  parseCreateClientInput,
  updateClient,
} from "../services/clientMaintenance.js";
import {
  ClientGstExistsError,
  ClientMobileExistsError,
  ClientNotFoundError,
  ClientValidationError,
} from "../services/clientMaintenanceErrors.js";
import {
  createClientMaintenanceWorld,
  GUJARAT_STATE_ID,
  SURAT_CITY_ID,
  validCreatePayload,
  validUpdatePayload,
} from "./helpers/clientMaintenanceWorld.mjs";
import { randomUUID } from "node:crypto";

describe("createClient", () => {
  it("creates a client with required fields and location", async () => {
    const world = createClientMaintenanceWorld();
    const client = await createClient(world.deps, validCreatePayload());

    assert.equal(client.name, "Acme Traders");
    assert.equal(client.mobile, "9876543210");
    assert.equal(client.state_name, "Gujarat");
    assert.equal(client.city_name, "Surat");
    assert.equal(world.clientsByMobile.size, 1);
  });

  it("rejects a duplicate mobile", async () => {
    const world = createClientMaintenanceWorld();
    await createClient(world.deps, validCreatePayload());

    await assert.rejects(
      () => createClient(world.deps, validCreatePayload({ mobile: "9876543210" })),
      ClientMobileExistsError
    );
    assert.equal(world.clientsByMobile.get("9876543210").name, "Acme Traders");
  });

  it("allows creating without state and city", async () => {
    const world = createClientMaintenanceWorld();

    const client = await createClient(
      world.deps,
      validCreatePayload({ state_id: "", city_id: "", mobile: "9000000099" })
    );

    assert.equal(client.state_id, null);
    assert.equal(client.city_id, null);
    assert.equal(client.state_name, null);
    assert.equal(client.city_name, null);
  });

  it("rejects a city without a state", async () => {
    const world = createClientMaintenanceWorld();

    await assert.rejects(
      () =>
        createClient(
          world.deps,
          validCreatePayload({
            state_id: "",
            city_id: SURAT_CITY_ID,
            mobile: "9000000098",
          })
        ),
      (error) => {
        assert.ok(error instanceof ClientValidationError);
        assert.match(error.message, /state is required when city/i);
        return true;
      }
    );
  });

  it("rejects a city that does not belong to the selected state", async () => {
    const otherStateId = randomUUID();
    const otherCityId = randomUUID();
    const world = createClientMaintenanceWorld({
      states: [
        {
          state_id: otherStateId,
          country_id: "313df106-720a-464d-a26c-fa483e5cc111",
          name: "Maharashtra",
          is_active: true,
        },
      ],
      cities: [
        {
          city_id: otherCityId,
          state_id: otherStateId,
          name: "Mumbai",
          is_active: true,
        },
      ],
    });

    await assert.rejects(
      () =>
        createClient(
          world.deps,
          validCreatePayload({ state_id: GUJARAT_STATE_ID, city_id: otherCityId })
        ),
      (error) => {
        assert.ok(error instanceof ClientValidationError);
        assert.match(error.message, /does not belong/i);
        return true;
      }
    );
  });

  it("stores optional profile fields as empty when omitted", async () => {
    const world = createClientMaintenanceWorld();
    const client = await createClient(world.deps, validCreatePayload());

    assert.equal(client.pincode, null);
    assert.equal(client.gst_number, null);
    assert.equal(client.contact_person, null);
    assert.equal(client.contact_number, null);
  });

  it("validates pincode, contact number, and GST formats when present", async () => {
    const world = createClientMaintenanceWorld();

    await assert.rejects(
      () => createClient(world.deps, validCreatePayload({ pincode: "12345" })),
      ClientValidationError
    );
    await assert.rejects(
      () => createClient(world.deps, validCreatePayload({ contact_number: "123" })),
      ClientValidationError
    );
    await assert.rejects(
      () => createClient(world.deps, validCreatePayload({ gst_number: "SHORT" })),
      ClientValidationError
    );
  });

  it("normalizes GST to uppercase without spaces before storing", async () => {
    const world = createClientMaintenanceWorld();
    const gst = world.validGst;
    const spaced = `${gst.slice(0, 2)} ${gst.slice(2, 7)} ${gst.slice(7)}`.toLowerCase();

    const client = await createClient(
      world.deps,
      validCreatePayload({ mobile: "9000000001", gst_number: spaced })
    );

    assert.equal(client.gst_number, gst);
    assert.equal(normalizeGstNumber(spaced), gst);
  });

  it("rejects a second client that reuses a stored GST number", async () => {
    const world = createClientMaintenanceWorld();
    const gst = world.validGst;

    await createClient(
      world.deps,
      validCreatePayload({ mobile: "9000000001", gst_number: gst })
    );

    await assert.rejects(
      () =>
        createClient(
          world.deps,
          validCreatePayload({ mobile: "9000000002", gst_number: gst })
        ),
      ClientGstExistsError
    );
  });

  it("allows several clients with no GST number", async () => {
    const world = createClientMaintenanceWorld();

    await createClient(world.deps, validCreatePayload({ mobile: "9000000001" }));
    await createClient(world.deps, validCreatePayload({ mobile: "9000000002" }));

    assert.equal(world.clientsByGst.size, 0);
    assert.equal(world.clientsByMobile.size, 2);
  });

  it("treats blank optional strings as empty in parseCreateClientInput", () => {
    const parsed = parseCreateClientInput(
      validCreatePayload({
        pincode: "   ",
        gst_number: "",
        contact_person: "",
        contact_number: "",
      })
    );

    assert.equal(parsed.pincode, null);
    assert.equal(parsed.gstNumber, null);
    assert.equal(parsed.contactPerson, null);
    assert.equal(parsed.contactNumber, null);
  });

  it("allows contact number to match billing mobile", async () => {
    const world = createClientMaintenanceWorld();
    const client = await createClient(
      world.deps,
      validCreatePayload({ contact_number: "9876543210" })
    );
    assert.equal(client.contact_number, "9876543210");
  });
});

describe("client GST not applicable", () => {
  it("creates a client marked GST not applicable with an empty GST number", async () => {
    const world = createClientMaintenanceWorld();
    const client = await createClient(
      world.deps,
      validCreatePayload({ mobile: "9000000101", gst_not_applicable: true })
    );

    assert.equal(client.gst_not_applicable, true);
    assert.equal(client.gst_number, null);
  });

  it("defaults GST not applicable to off for a new client", async () => {
    const world = createClientMaintenanceWorld();
    const client = await createClient(
      world.deps,
      validCreatePayload({ mobile: "9000000102" })
    );

    assert.equal(client.gst_not_applicable, false);
    assert.equal(client.gst_number, null);
  });

  it("rejects a payload that sends both a GSTIN and GST not applicable", async () => {
    const world = createClientMaintenanceWorld();
    const gst = world.validGst;

    await assert.rejects(
      () =>
        createClient(
          world.deps,
          validCreatePayload({
            mobile: "9000000103",
            gst_number: gst,
            gst_not_applicable: true,
          })
        ),
      (error) => {
        assert.ok(error instanceof ClientValidationError);
        assert.match(error.message, /cannot have both/i);
        return true;
      }
    );
  });

  it("allows more than one client marked GST not applicable", async () => {
    const world = createClientMaintenanceWorld();

    await createClient(
      world.deps,
      validCreatePayload({ mobile: "9000000104", gst_not_applicable: true })
    );
    await createClient(
      world.deps,
      validCreatePayload({ mobile: "9000000105", gst_not_applicable: true })
    );

    assert.equal(world.clientsByGst.size, 0);
    assert.equal(world.clientsByMobile.size, 2);
    assert.equal(world.clientsByMobile.get("9000000104").gst_not_applicable, true);
    assert.equal(world.clientsByMobile.get("9000000105").gst_not_applicable, true);
  });

  it("rejects the letters N/A as a GST number", async () => {
    const world = createClientMaintenanceWorld();

    await assert.rejects(
      () => createClient(world.deps, validCreatePayload({ mobile: "9000000106", gst_number: "N/A" })),
      ClientValidationError
    );
  });

  it("clears a saved GSTIN when GST not applicable is turned on", async () => {
    const world = createClientMaintenanceWorld();
    const gst = world.validGst;

    await createClient(
      world.deps,
      validCreatePayload({ mobile: "9000000107", gst_number: gst })
    );

    const client = await updateClient(
      world.deps,
      "9000000107",
      validUpdatePayload({ gst_not_applicable: true, gst_number: undefined })
    );

    assert.equal(client.gst_not_applicable, true);
    assert.equal(client.gst_number, null);
    assert.equal(world.clientsByGst.size, 0);
  });

  it("returns the client to blank GST when the mark is turned off", async () => {
    const world = createClientMaintenanceWorld();

    await createClient(
      world.deps,
      validCreatePayload({ mobile: "9000000108", gst_not_applicable: true })
    );

    const client = await updateClient(
      world.deps,
      "9000000108",
      validUpdatePayload({ gst_not_applicable: false })
    );

    assert.equal(client.gst_not_applicable, false);
    assert.equal(client.gst_number, null);
  });

  it("stores a GSTIN in the third GST state", async () => {
    const world = createClientMaintenanceWorld();
    const gst = world.validGst;

    const client = await createClient(
      world.deps,
      validCreatePayload({ mobile: "9000000109", gst_number: gst })
    );

    assert.equal(client.gst_not_applicable, false);
    assert.equal(client.gst_number, gst);
  });
});

describe("updateClient", () => {
  it("updates profile for an existing mobile without changing mobile", async () => {
    const world = createClientMaintenanceWorld();
    await applyBillCreateClientSync(world.deps, {
      mobile: "9876543210",
      name: "Bill Buyer",
      address: "Market Road",
    });

    const client = await updateClient(
      world.deps,
      "9876543210",
      validUpdatePayload({ name: "Bill Buyer", address: "Market Road" })
    );

    assert.equal(client.mobile, "9876543210");
    assert.equal(client.state_name, "Gujarat");
    assert.equal(client.city_name, "Surat");
    assert.equal(world.clientsByMobile.get("9876543210").name, "Bill Buyer");
  });

  it("allows saving the client's own GST number again", async () => {
    const world = createClientMaintenanceWorld();
    const gst = world.validGst;
    await createClient(
      world.deps,
      validCreatePayload({ mobile: "9000000001", gst_number: gst })
    );

    const client = await updateClient(
      world.deps,
      "9000000001",
      validUpdatePayload({ mobile: "9000000001", gst_number: gst, name: "Renamed" })
    );

    assert.equal(client.gst_number, gst);
    assert.equal(client.name, "Renamed");
  });

  it("rejects edit when the client does not exist", async () => {
    const world = createClientMaintenanceWorld();
    await assert.rejects(
      () => updateClient(world.deps, "9000000099", validUpdatePayload()),
      ClientNotFoundError
    );
  });

  it("still accepts an inactive state and city already stored on the client", async () => {
    const world = createClientMaintenanceWorld();
    await createClient(world.deps, validCreatePayload({ mobile: "9000000003" }));
    const state = world.stateById.get(GUJARAT_STATE_ID);
    const city = world.cityById.get(SURAT_CITY_ID);
    state.is_active = false;
    city.is_active = false;

    const client = await updateClient(
      world.deps,
      "9000000003",
      validUpdatePayload({ mobile: "9000000003", name: "Still Here" })
    );

    assert.equal(client.state_name, "Gujarat");
    assert.equal(client.city_name, "Surat");
    assert.equal(client.name, "Still Here");
  });
});

describe("receiver name follows client on updateClient", () => {
  it("sets the receiver name on every bill for that mobile across collections when the name changes", async () => {
    const world = createClientMaintenanceWorld();
    const collectionA = randomUUID();
    const collectionB = randomUUID();
    await createClient(world.deps, validCreatePayload({ mobile: "9000000200" }));

    const billA = world.seedBill({
      collection_id: collectionA,
      receiver_mobile: "9000000200",
      receiver_name: "Old Name",
    });
    const billB = world.seedBill({
      collection_id: collectionB,
      receiver_mobile: "9000000200",
      receiver_name: "Old Name",
    });

    await updateClient(
      world.deps,
      "9000000200",
      validUpdatePayload({ name: "New Name" })
    );

    assert.equal(billA.receiver_name, "New Name");
    assert.equal(billB.receiver_name, "New Name");
    assert.equal(world.clientsByMobile.get("9000000200").name, "New Name");
  });

  it("leaves bills for a different mobile unchanged", async () => {
    const world = createClientMaintenanceWorld();
    await createClient(world.deps, validCreatePayload({ mobile: "9000000201" }));
    await createClient(world.deps, validCreatePayload({ mobile: "9000000202", name: "Other Client" }));

    const renamedClientsBill = world.seedBill({
      collection_id: randomUUID(),
      receiver_mobile: "9000000201",
      receiver_name: "Old Name",
    });
    const otherBill = world.seedBill({
      collection_id: randomUUID(),
      receiver_mobile: "9000000202",
      receiver_name: "Other Client",
    });

    await updateClient(
      world.deps,
      "9000000201",
      validUpdatePayload({ name: "New Name" })
    );

    assert.equal(renamedClientsBill.receiver_name, "New Name");
    assert.equal(otherBill.receiver_name, "Other Client");
  });

  it("keeps copied address, GST, and contacts on each bill when only the name changes", async () => {
    const world = createClientMaintenanceWorld();
    const gst = world.validGst;
    await createClient(
      world.deps,
      validCreatePayload({ mobile: "9000000203", gst_number: gst })
    );

    const billOne = world.seedBill({
      collection_id: randomUUID(),
      receiver_mobile: "9000000203",
      receiver_name: "Old Name",
      receiver_address: "First copied address",
      receiver_gst_number: gst,
      receiver_contact_person: "First contact",
      receiver_contact_number: "9000000001",
    });
    const billTwo = world.seedBill({
      collection_id: randomUUID(),
      receiver_mobile: "9000000203",
      receiver_name: "Old Name",
      receiver_address: "Second copied address",
      receiver_gst_number: "N/A",
      receiver_contact_person: "Second contact",
      receiver_contact_number: "9000000002",
    });

    await updateClient(
      world.deps,
      "9000000203",
      validUpdatePayload({
        name: "New Name",
        address: "Client address changed",
        gst_not_applicable: true,
        contact_person: "New contact",
        contact_number: "9111111111",
      })
    );

    assert.equal(billOne.receiver_name, "New Name");
    assert.equal(billOne.receiver_address, "First copied address");
    assert.equal(billOne.receiver_gst_number, gst);
    assert.equal(billOne.receiver_contact_person, "First contact");
    assert.equal(billOne.receiver_contact_number, "9000000001");

    assert.equal(billTwo.receiver_name, "New Name");
    assert.equal(billTwo.receiver_address, "Second copied address");
    assert.equal(billTwo.receiver_gst_number, "N/A");
    assert.equal(billTwo.receiver_contact_person, "Second contact");
    assert.equal(billTwo.receiver_contact_number, "9000000002");
  });

  it("still renames bills when the client no longer has a GST number", async () => {
    const world = createClientMaintenanceWorld();
    const gst = world.validGst;
    await createClient(
      world.deps,
      validCreatePayload({ mobile: "9000000204", gst_number: gst })
    );
    const bill = world.seedBill({
      collection_id: randomUUID(),
      receiver_mobile: "9000000204",
      receiver_name: "Old Name",
    });

    await updateClient(
      world.deps,
      "9000000204",
      validUpdatePayload({
        name: "New Name",
        gst_not_applicable: false,
        gst_number: "",
      })
    );

    assert.equal(bill.receiver_name, "New Name");
  });

  it("leaves every bill alone when the name is unchanged", async () => {
    const world = createClientMaintenanceWorld();
    await createClient(world.deps, validCreatePayload({ mobile: "9000000205" }));
    const bill = world.seedBill({
      collection_id: randomUUID(),
      receiver_mobile: "9000000205",
      receiver_name: "Acme Traders",
    });

    await updateClient(
      world.deps,
      "9000000205",
      validUpdatePayload({
        name: "Acme Traders",
        address: "New street",
        contact_person: "Ravi",
      })
    );

    assert.equal(bill.receiver_name, "Acme Traders");
    assert.equal(world.clientsByMobile.get("9000000205").address, "New street");
  });

  it("does not update bills when the saved name only trims whitespace", async () => {
    const world = createClientMaintenanceWorld();
    await createClient(world.deps, validCreatePayload({ mobile: "9000000206", name: "Acme Traders" }));
    const bill = world.seedBill({
      collection_id: randomUUID(),
      receiver_mobile: "9000000206",
      receiver_name: "Acme Traders",
    });

    await updateClient(
      world.deps,
      "9000000206",
      validUpdatePayload({ name: "  Acme Traders  " })
    );

    assert.equal(bill.receiver_name, "Acme Traders");
    assert.equal(world.clientsByMobile.get("9000000206").name, "Acme Traders");
  });

  it("updates bills when the name differs only by capital letters", async () => {
    const world = createClientMaintenanceWorld();
    await createClient(world.deps, validCreatePayload({ mobile: "9000000207", name: "Priya" }));
    const bill = world.seedBill({
      collection_id: randomUUID(),
      receiver_mobile: "9000000207",
      receiver_name: "Priya",
    });

    await updateClient(
      world.deps,
      "9000000207",
      validUpdatePayload({ name: "PRIYA" })
    );

    assert.equal(bill.receiver_name, "PRIYA");
  });

  it("does not update bills when adding a new client", async () => {
    const world = createClientMaintenanceWorld();
    const bill = world.seedBill({
      collection_id: randomUUID(),
      receiver_mobile: "9000000208",
      receiver_name: "Unrelated",
    });

    await createClient(world.deps, validCreatePayload({ mobile: "9000000209" }));

    assert.equal(bill.receiver_name, "Unrelated");
  });

  it("does not save the client name when renaming bills fails", async () => {
    const world = createClientMaintenanceWorld();
    await createClient(world.deps, validCreatePayload({ mobile: "9000000210" }));
    world.seedBill({
      collection_id: randomUUID(),
      receiver_mobile: "9000000210",
      receiver_name: "Old Name",
    });
    world.deps.__failBillReceiverRename = true;

    await assert.rejects(
      () =>
        updateClient(
          world.deps,
          "9000000210",
          validUpdatePayload({ name: "New Name" })
        ),
      /bill receiver rename failed/
    );

    assert.equal(world.clientsByMobile.get("9000000210").name, "Acme Traders");
    assert.equal(world.bills[0].receiver_name, "Old Name");
  });
});

describe("receiver name follows client on applyBillCreateClientSync", () => {
  it("sets the receiver name on every bill for that mobile across collections when the order save types a different name", async () => {
    const world = createClientMaintenanceWorld();
    const collectionA = randomUUID();
    const collectionB = randomUUID();
    await createClient(
      world.deps,
      validCreatePayload({ mobile: "9000000300", name: "Old Name" })
    );

    const billA = world.seedBill({
      collection_id: collectionA,
      receiver_mobile: "9000000300",
      receiver_name: "Old Name",
    });
    const billB = world.seedBill({
      collection_id: collectionB,
      receiver_mobile: "9000000300",
      receiver_name: "Old Name",
    });

    await applyBillCreateClientSync(world.deps, {
      mobile: "9000000300",
      name: "New Name",
      address: "Order address",
    });

    assert.equal(billA.receiver_name, "New Name");
    assert.equal(billB.receiver_name, "New Name");
    assert.equal(world.clientsByMobile.get("9000000300").name, "New Name");
  });

  it("keeps copied address, GST, and contacts on each bill when only the name changes", async () => {
    const world = createClientMaintenanceWorld();
    const gst = world.validGst;
    await createClient(
      world.deps,
      validCreatePayload({ mobile: "9000000301", name: "Old Name", gst_number: gst })
    );

    const billOne = world.seedBill({
      collection_id: randomUUID(),
      receiver_mobile: "9000000301",
      receiver_name: "Old Name",
      receiver_address: "First copied address",
      receiver_gst_number: gst,
      receiver_contact_person: "First contact",
      receiver_contact_number: "9000000001",
    });
    const billTwo = world.seedBill({
      collection_id: randomUUID(),
      receiver_mobile: "9000000301",
      receiver_name: "Old Name",
      receiver_address: "Second copied address",
      receiver_gst_number: "N/A",
      receiver_contact_person: "Second contact",
      receiver_contact_number: "9000000002",
    });

    await applyBillCreateClientSync(world.deps, {
      mobile: "9000000301",
      name: "New Name",
      address: "Typed on order",
    });

    assert.equal(billOne.receiver_name, "New Name");
    assert.equal(billOne.receiver_address, "First copied address");
    assert.equal(billOne.receiver_gst_number, gst);
    assert.equal(billOne.receiver_contact_person, "First contact");
    assert.equal(billOne.receiver_contact_number, "9000000001");

    assert.equal(billTwo.receiver_name, "New Name");
    assert.equal(billTwo.receiver_address, "Second copied address");
    assert.equal(billTwo.receiver_gst_number, "N/A");
    assert.equal(billTwo.receiver_contact_person, "Second contact");
    assert.equal(billTwo.receiver_contact_number, "9000000002");
  });

  it("does not save the client name when renaming bills fails", async () => {
    const world = createClientMaintenanceWorld();
    await createClient(
      world.deps,
      validCreatePayload({ mobile: "9000000302", name: "Acme Traders", address: "Ring Road" })
    );
    world.seedBill({
      collection_id: randomUUID(),
      receiver_mobile: "9000000302",
      receiver_name: "Old Name",
    });
    world.deps.__failBillReceiverRename = true;

    await assert.rejects(
      () =>
        applyBillCreateClientSync(world.deps, {
          mobile: "9000000302",
          name: "New Name",
          address: "Typed on order",
        }),
      /bill receiver rename failed/
    );

    assert.equal(world.clientsByMobile.get("9000000302").name, "Acme Traders");
    assert.equal(world.clientsByMobile.get("9000000302").address, "Ring Road");
    assert.equal(world.bills[0].receiver_name, "Old Name");
  });

  it("leaves every bill alone when the order save keeps the name and only changes the address", async () => {
    const world = createClientMaintenanceWorld();
    await createClient(
      world.deps,
      validCreatePayload({ mobile: "9000000303", name: "Acme Traders", address: "Ring Road" })
    );
    const bill = world.seedBill({
      collection_id: randomUUID(),
      receiver_mobile: "9000000303",
      receiver_name: "Acme Traders",
    });

    await applyBillCreateClientSync(world.deps, {
      mobile: "9000000303",
      name: "Acme Traders",
      address: "New street from order",
    });

    assert.equal(bill.receiver_name, "Acme Traders");
    assert.equal(world.clientsByMobile.get("9000000303").address, "New street from order");
  });

  it("leaves every bill alone when the order save omits the name", async () => {
    const world = createClientMaintenanceWorld();
    await createClient(
      world.deps,
      validCreatePayload({ mobile: "9000000304", name: "Acme Traders" })
    );
    const bill = world.seedBill({
      collection_id: randomUUID(),
      receiver_mobile: "9000000304",
      receiver_name: "Acme Traders",
    });

    await applyBillCreateClientSync(world.deps, {
      mobile: "9000000304",
      address: "Only address on order",
    });

    assert.equal(bill.receiver_name, "Acme Traders");
    assert.equal(world.clientsByMobile.get("9000000304").name, "Acme Traders");
    assert.equal(world.clientsByMobile.get("9000000304").address, "Only address on order");
  });

  it("does not update bills when the order save is for a new mobile", async () => {
    const world = createClientMaintenanceWorld();
    const bill = world.seedBill({
      collection_id: randomUUID(),
      receiver_mobile: "9000000305",
      receiver_name: "Unrelated",
    });

    await applyBillCreateClientSync(world.deps, {
      mobile: "9000000399",
      name: "Brand New Client",
      address: "New shop",
    });

    assert.equal(bill.receiver_name, "Unrelated");
    assert.equal(world.clientsByMobile.get("9000000399").name, "Brand New Client");
  });

  it("leaves stored order names unchanged while the client name changes", async () => {
    const world = createClientMaintenanceWorld();
    await createClient(
      world.deps,
      validCreatePayload({ mobile: "9000000306", name: "Old Name" })
    );
    world.seedBill({
      collection_id: randomUUID(),
      receiver_mobile: "9000000306",
      receiver_name: "Old Name",
    });
    const otherOrder = world.seedOrder({
      mobile: "9000000306",
      name: "Other order still says this",
    });
    const savingOrder = world.seedOrder({
      mobile: "9000000306",
      name: "Name typed on the order being saved",
    });

    await applyBillCreateClientSync(world.deps, {
      mobile: "9000000306",
      name: "New Name",
      address: "From this order save",
    });

    assert.equal(otherOrder.name, "Other order still says this");
    assert.equal(savingOrder.name, "Name typed on the order being saved");
    assert.equal(world.clientsByMobile.get("9000000306").name, "New Name");
  });
});

describe("applyBillCreateClientSync", () => {
  it("inserts a client with an empty profile for a new mobile", async () => {
    const world = createClientMaintenanceWorld();
    const client = await applyBillCreateClientSync(world.deps, {
      mobile: "9111111111",
      name: "Walk-in",
      address: "Shop Front",
    });

    assert.equal(client.mobile, "9111111111");
    assert.equal(client.pincode, null);
    assert.equal(client.state_id, null);
    assert.equal(client.gst_number, null);
  });

  it("replaces only name and address on a later bill while the profile stays", async () => {
    const world = createClientMaintenanceWorld();
    const gst = world.validGst;

    await applyBillCreateClientSync(world.deps, {
      mobile: "9222222222",
      name: "First Bill Name",
      address: "First Bill Address",
    });

    await updateClient(
      world.deps,
      "9222222222",
      validUpdatePayload({
        mobile: "9222222222",
        name: "First Bill Name",
        address: "First Bill Address",
        pincode: "395007",
        gst_number: gst,
        contact_person: "Ravi",
        contact_number: "9000000004",
      })
    );

    const afterBill = await applyBillCreateClientSync(world.deps, {
      mobile: "9222222222",
      name: "Second Bill Name",
      address: "Second Bill Address",
    });

    assert.equal(afterBill.name, "Second Bill Name");
    assert.equal(afterBill.address, "Second Bill Address");
    assert.equal(afterBill.pincode, "395007");
    assert.equal(afterBill.gst_number, gst);
    assert.equal(afterBill.contact_person, "Ravi");
    assert.equal(afterBill.contact_number, "9000000004");
    assert.equal(afterBill.state_id, GUJARAT_STATE_ID);
    assert.equal(afterBill.city_id, SURAT_CITY_ID);
  });

  it("leaves an empty profile empty when a later bill updates name and address", async () => {
    const world = createClientMaintenanceWorld();

    await applyBillCreateClientSync(world.deps, {
      mobile: "9333333333",
      name: "Thin Client",
      address: "No Profile Yet",
    });

    const afterBill = await applyBillCreateClientSync(world.deps, {
      mobile: "9333333333",
      name: "Updated Thin",
      address: "Still No Profile",
    });

    assert.equal(afterBill.pincode, null);
    assert.equal(afterBill.state_id, null);
    assert.equal(afterBill.gst_number, null);
  });
});
