import { useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import BreadCrum from "@/components/breadcrum/BreadCrum";
import { useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import MutationError from "@/components/Errors/MutationError";
import QueryError from "@/components/Errors/QueryError";
import { toast } from "react-toastify";
import ReactSelect from "@/components/ui/react-select/react-select";
import { createClient, getClientByMobileNumber, updateClient } from "@/services/clients";
import { getCities, getCountries, getStates } from "@/services/common";
import { Textarea } from "@/components/ui/textarea";
import { Spinner } from "@/components/ui/spinner";
import { ArrowLeft } from "lucide-react";
import { RequiredMark } from "@/components/form/RequiredMark";
import { Switch } from "@/components/ui/switch";

const placeCursorAtEnd = (event) => {
    const field = event.target;
    const length = field.value?.length ?? 0;
    requestAnimationFrame(() => {
        if (document.activeElement !== field || typeof field.setSelectionRange !== "function") {
            return;
        }
        field.setSelectionRange(length, length);
    });
};

const gstinPattern = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

const optionalIdField = () =>
    yup
        .string()
        .transform((value) => (value === "" ? undefined : value))
        .notRequired();

const buildSchema = (isEdit) =>
    yup.object().shape({
        name: yup.string().trim().required("Name is required").max(100),
        mobile: isEdit
            ? yup.string().required()
            : yup
                  .string()
                  .required("Mobile is required")
                  .matches(/^\d{10}$/, "Mobile must be exactly 10 digits"),
        address: yup.string().trim().required("Address is required").max(255),
        pincode: yup
            .string()
            .transform((value) => (value === "" ? undefined : value))
            .notRequired()
            .matches(/^\d{6}$/, { message: "Pincode must be exactly 6 digits", excludeEmptyString: true }),
        state_id: optionalIdField(),
        city_id: optionalIdField().test(
            "city-needs-state",
            "Select a state before choosing a city",
            function (value) {
                if (!value) return true;
                return Boolean(this.parent.state_id);
            }
        ),
        gst_not_applicable: yup.boolean().default(false),
        gst_number: yup
            .string()
            .transform((value) => (value === "" ? undefined : value?.replace(/\s+/g, "").toUpperCase()))
            .notRequired()
            .test("gstin", "GST number must be a valid 15-character GSTIN", function (value) {
                if (this.parent.gst_not_applicable) {
                    return true;
                }
                if (!value) {
                    return true;
                }
                if (value === "N/A") {
                    return false;
                }
                return value.length === 15 && gstinPattern.test(value);
            }),
        contact_person: yup.string().trim().max(100).notRequired(),
        contact_number: yup
            .string()
            .transform((value) => (value === "" ? undefined : value))
            .notRequired()
            .matches(/^\d{10}$/, { message: "Contact number must be exactly 10 digits", excludeEmptyString: true }),
    });

const emptyValues = {
    name: "",
    mobile: "",
    address: "",
    pincode: "",
    state_id: "",
    city_id: "",
    gst_not_applicable: false,
    gst_number: "",
    contact_person: "",
    contact_number: "",
};

function FormSection({ title, description, children }) {
    return (
        <section className="space-y-4">
            <div className="space-y-1">
                <h3 className="text-sm font-semibold text-foreground">{title}</h3>
                {description ? (
                    <p className="text-sm text-muted-foreground">{description}</p>
                ) : null}
            </div>
            <div className="space-y-4">{children}</div>
        </section>
    );
}

const ClientForm = () => {
    const { mobile: editMobile } = useParams();
    const isEdit = Boolean(editMobile);
    const queryClient = useQueryClient();
    const navigate = useNavigate();
    const schema = useMemo(() => buildSchema(isEdit), [isEdit]);

    const form = useForm({
        resolver: yupResolver(schema),
        defaultValues: emptyValues,
    });

    const selectedStateId = form.watch("state_id");
    const gstNotApplicable = form.watch("gst_not_applicable");

    const {
        data: existingClient,
        isLoading: isClientLoading,
        isError: isClientError,
        error: clientError,
    } = useQuery({
        queryKey: ["client", editMobile],
        queryFn: async () => {
            const response = await getClientByMobileNumber(editMobile);
            return response.data?.client ?? null;
        },
        enabled: isEdit,
    });

    const {
        data: countries,
        isLoading: isCountriesLoading,
        isError: isCountriesError,
        error: countriesError,
    } = useQuery({
        queryKey: ["countries"],
        queryFn: async () => {
            const response = await getCountries();
            return response.data?.countries ?? [];
        },
    });

    const indiaCountryId = useMemo(
        () => countries?.find((c) => c.iso2 === "IN")?.country_id,
        [countries]
    );

    const {
        data: states,
        isLoading: isStatesLoading,
        isError: isStatesError,
        error: statesError,
    } = useQuery({
        queryKey: ["states", indiaCountryId],
        queryFn: async () => {
            const response = await getStates(indiaCountryId);
            return response.data?.states ?? [];
        },
        enabled: Boolean(indiaCountryId),
    });

    const {
        data: cities,
        isLoading: isCitiesLoading,
        isError: isCitiesError,
        error: citiesError,
    } = useQuery({
        queryKey: ["cities", selectedStateId],
        queryFn: async () => {
            const response = await getCities(selectedStateId);
            return response.data?.cities ?? [];
        },
        enabled: Boolean(selectedStateId),
    });

    const stateOptions = useMemo(() => {
        const options = states?.map((s) => ({ label: s.name, value: s.state_id })) ?? [];
        if (
            existingClient?.state_id &&
            existingClient?.state_name &&
            !options.some((o) => o.value === existingClient.state_id)
        ) {
            options.push({
                label: existingClient.state_name,
                value: existingClient.state_id,
            });
        }
        return options;
    }, [states, existingClient]);

    const cityOptions = useMemo(() => {
        const options = cities?.map((c) => ({ label: c.name, value: c.city_id })) ?? [];
        if (
            existingClient?.city_id &&
            existingClient?.city_name &&
            !options.some((o) => o.value === existingClient.city_id)
        ) {
            options.push({
                label: existingClient.city_name,
                value: existingClient.city_id,
            });
        }
        return options;
    }, [cities, existingClient]);

    useEffect(() => {
        if (!isEdit || !existingClient) {
            return;
        }
        form.reset({
            name: existingClient.name ?? "",
            mobile: existingClient.mobile ?? "",
            address: existingClient.address ?? "",
            pincode: existingClient.pincode ?? "",
            state_id: existingClient.state_id ?? "",
            city_id: existingClient.city_id ?? "",
            gst_not_applicable: Boolean(existingClient.gst_not_applicable),
            gst_number: existingClient.gst_not_applicable
                ? ""
                : (existingClient.gst_number ?? ""),
            contact_person: existingClient.contact_person ?? "",
            contact_number: existingClient.contact_number ?? "",
        });
    }, [isEdit, existingClient, form]);

    useEffect(() => {
        const cityId = form.getValues("city_id");
        const stateId = form.getValues("state_id");
        if (!cityId || !cities?.length) {
            return;
        }
        const stillValid = cities.some((c) => c.city_id === cityId);
        const savedLocationUnchanged =
            isEdit &&
            existingClient &&
            stateId === (existingClient.state_id ?? "") &&
            cityId === (existingClient.city_id ?? "");
        if (!stillValid && !savedLocationUnchanged) {
            form.setValue("city_id", "");
        }
    }, [selectedStateId, cities, form, isEdit, existingClient]);

    const saveMutation = useMutation({
        mutationFn: async (data) => {
            const payload = {
                name: data.name,
                address: data.address,
                pincode: data.pincode || undefined,
                state_id: data.state_id || undefined,
                city_id: data.city_id || undefined,
                gst_not_applicable: Boolean(data.gst_not_applicable),
                gst_number: data.gst_not_applicable ? undefined : data.gst_number || undefined,
                contact_person: data.contact_person || undefined,
                contact_number: data.contact_number || undefined,
            };
            if (isEdit) {
                const response = await updateClient(editMobile, payload);
                return response.data;
            }
            const response = await createClient({
                ...payload,
                mobile: data.mobile,
            });
            return response.data;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["clients"] });
            if (isEdit) {
                queryClient.invalidateQueries({ queryKey: ["client", editMobile] });
            }
            navigate("/clients");
            toast.success(isEdit ? "Client updated successfully" : "Client created successfully");
        },
        onError: (error) => {
            const message =
                error?.response?.data?.message ||
                (isEdit ? "Error updating client" : "Error creating client");
            error.message = message;
            toast.error(message);
        },
    });

    const onSubmit = (data) => {
        saveMutation.mutate(data);
    };

    const isLocationLoading = isCountriesLoading || isStatesLoading;
    const pageTitle = isEdit ? "Edit Client" : "Add Client";
    const formPath = isEdit ? `/clients/edit/${editMobile}` : "/clients/new";

    if (isEdit && isClientLoading) {
        return (
            <div className="flex items-center justify-center h-64">
                <Spinner />
            </div>
        );
    }

    return (
        <div>
            <div className="flex items-center justify-between px-5 border-b border-border py-3 mb-3">
                <div className="text-xl text-foreground font-semibold">
                    <BreadCrum
                        path={[
                            { path: "/", label: "Dashboard" },
                            { path: "/clients", label: "Clients" },
                            { path: formPath, label: pageTitle },
                        ]}
                    />
                </div>
                {isEdit && (
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => navigate("/clients")}
                    >
                        <ArrowLeft className="size-4" />
                        Back
                    </Button>
                )}
            </div>
            <div className="px-5 pb-10">
                {isClientError && <QueryError error={clientError} />}
                {isCountriesError && <QueryError error={countriesError} />}
                {isStatesError && <QueryError error={statesError} />}
                {isCitiesError && <QueryError error={citiesError} />}
                <div className="w-full rounded-lg border border-border bg-card p-6 shadow-sm">
                    <div className="mb-6 space-y-1">
                        <h2 className="text-lg font-semibold text-foreground">{pageTitle}</h2>
                        {isEdit ? (
                            <p className="text-sm text-muted-foreground max-w-3xl">
                                Name and address can change the next time a bill is created for this
                                mobile.
                            </p>
                        ) : null}
                    </div>
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
                            <MutationError mutation={saveMutation} />

                            <FormSection title="Basic details">
                                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                                    <FormField
                                        control={form.control}
                                        name="name"
                                        render={({ field }) => (
                                            <FormItem className="md:col-span-2 lg:col-span-2">
                                                <FormLabel>
                                                    Name
                                                    <RequiredMark />
                                                </FormLabel>
                                                <FormControl>
                                                    <Input
                                                        placeholder="Client or business name"
                                                        {...field}
                                                        onFocus={(event) => {
                                                            field.onFocus?.(event);
                                                            placeCursorAtEnd(event);
                                                        }}
                                                    />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={form.control}
                                        name="mobile"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>
                                                    Mobile
                                                    <RequiredMark />
                                                </FormLabel>
                                                <FormControl>
                                                    <Input
                                                        placeholder="10-digit mobile"
                                                        inputMode="numeric"
                                                        maxLength={10}
                                                        readOnly={isEdit}
                                                        disabled={isEdit}
                                                        className={isEdit ? "bg-muted" : undefined}
                                                        {...field}
                                                    />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </div>
                            </FormSection>

                            <FormSection title="Address & location">
                                <FormField
                                    control={form.control}
                                    name="address"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>
                                                Address
                                                <RequiredMark />
                                            </FormLabel>
                                            <FormControl>
                                                <Textarea
                                                    placeholder="Street, area, landmark"
                                                    rows={3}
                                                    {...field}
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                                    <FormField
                                        control={form.control}
                                        name="pincode"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Pincode</FormLabel>
                                                <FormControl>
                                                    <Input
                                                        placeholder="6-digit pincode"
                                                        inputMode="numeric"
                                                        maxLength={6}
                                                        {...field}
                                                    />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={form.control}
                                        name="state_id"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>State</FormLabel>
                                                <FormControl>
                                                    <ReactSelect
                                                        isClearable
                                                        options={stateOptions}
                                                        value={
                                                            stateOptions.find(
                                                                (o) => o.value === field.value
                                                            ) ?? null
                                                        }
                                                        onChange={(option) => {
                                                            const nextStateId = option?.value ?? "";
                                                            const previousStateId = field.value ?? "";
                                                            field.onChange(nextStateId);
                                                            if (nextStateId !== previousStateId) {
                                                                form.setValue("city_id", "");
                                                            }
                                                        }}
                                                        placeholder={
                                                            isLocationLoading
                                                                ? "Loading states..."
                                                                : "Select state (optional)"
                                                        }
                                                        isDisabled={isLocationLoading}
                                                    />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={form.control}
                                        name="city_id"
                                        render={({ field }) => (
                                            <FormItem className="md:col-span-2 lg:col-span-1">
                                                <FormLabel>City</FormLabel>
                                                <FormControl>
                                                    <ReactSelect
                                                        isClearable
                                                        options={cityOptions}
                                                        value={
                                                            cityOptions.find(
                                                                (o) => o.value === field.value
                                                            ) ?? null
                                                        }
                                                        onChange={(option) =>
                                                            field.onChange(option?.value ?? "")
                                                        }
                                                        placeholder={
                                                            !selectedStateId
                                                                ? "Select a state first"
                                                                : isCitiesLoading
                                                                  ? "Loading cities..."
                                                                  : "Select city (optional)"
                                                        }
                                                        isDisabled={
                                                            !selectedStateId || isCitiesLoading
                                                        }
                                                    />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </div>
                            </FormSection>

                            <FormSection title="GST & contact">
                                <FormField
                                    control={form.control}
                                    name="gst_not_applicable"
                                    render={({ field }) => (
                                        <FormItem className="flex flex-row items-center justify-between rounded-lg border border-border p-4">
                                            <div className="space-y-0.5">
                                                <FormLabel className="text-base">GST not applicable</FormLabel>
                                                <p className="text-sm text-muted-foreground">
                                                    Use when this client has no GSTIN but should appear on Bills.
                                                </p>
                                            </div>
                                            <FormControl>
                                                <Switch
                                                    checked={Boolean(field.value)}
                                                    onCheckedChange={(checked) => {
                                                        field.onChange(checked);
                                                        if (checked) {
                                                            form.setValue("gst_number", "");
                                                        }
                                                    }}
                                                    aria-label="GST not applicable"
                                                />
                                            </FormControl>
                                        </FormItem>
                                    )}
                                />
                                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                                    <FormField
                                        control={form.control}
                                        name="gst_number"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>GST number</FormLabel>
                                                <FormControl>
                                                    <Input
                                                        placeholder="15-character GSTIN"
                                                        disabled={gstNotApplicable}
                                                        value={gstNotApplicable ? "N/A" : field.value}
                                                        onChange={(event) => {
                                                            const next = event.target.value;
                                                            field.onChange(next);
                                                            const compact = next.replace(/\s+/g, "");
                                                            if (compact.length > 0) {
                                                                form.setValue("gst_not_applicable", false);
                                                            }
                                                        }}
                                                        onBlur={field.onBlur}
                                                        name={field.name}
                                                        ref={field.ref}
                                                    />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={form.control}
                                        name="contact_person"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Contact person</FormLabel>
                                                <FormControl>
                                                    <Input placeholder="Name" {...field} />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={form.control}
                                        name="contact_number"
                                        render={({ field }) => (
                                            <FormItem className="md:col-span-2 lg:col-span-1">
                                                <FormLabel>Contact number</FormLabel>
                                                <FormControl>
                                                    <Input
                                                        placeholder="10-digit number"
                                                        inputMode="numeric"
                                                        maxLength={10}
                                                        {...field}
                                                    />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </div>
                            </FormSection>

                            <div className="flex flex-wrap gap-3 border-t border-border pt-6">
                                <Button
                                    type="submit"
                                    variant="indigo"
                                    disabled={saveMutation.isPending}
                                >
                                    {saveMutation.isPending ? "Saving…" : "Save client"}
                                </Button>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => navigate("/clients")}
                                >
                                    Cancel
                                </Button>
                            </div>
                        </form>
                    </Form>
                </div>
            </div>
        </div>
    );
};

export default ClientForm;
