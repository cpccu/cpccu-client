"use client";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPaperPlane } from "@fortawesome/free-solid-svg-icons";
import { useContext, useEffect, useState } from "react";
import ContactScroll from "@/Context/ContactScroll/ContactScroll";
import { useSendContactMessageMutation } from "@/features/contact/contactApi";
import {
  CONTACT_LIMITS,
  stripControlChars,
  validateContactForm,
} from "@/lib/input-validation";

export default function ContactMain() {
  const { setTarget } = useContext(ContactScroll);
  const [sendContactMessage, { isLoading, isSuccess, reset }] =
    useSendContactMessageMutation();
  const [formData, setFormData] = useState({
    email: "",
    message: "",
    name: "",
    subject: "",
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    setTarget("contactTarget");
  }, [setTarget]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    const sanitized = stripControlChars(value, {
      allowNewlines: name === "message",
    });

    setFormData((current) => ({
      ...current,
      [name]: sanitized,
    }));

    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: "" }));
    }
    if (submitError) {
      setSubmitError("");
    }
    if (isSuccess) {
      reset();
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitError("");

    const validation = validateContactForm(formData);
    if (!validation.success) {
      setFieldErrors(validation.errors);
      return;
    }

    setFieldErrors({});
    try {
      await sendContactMessage(validation.data).unwrap();
      setFormData({ email: "", message: "", name: "", subject: "" });
    } catch (err) {
      const status = err?.status;
      const serverMsg = err?.data?.message;
      if (status === 429) {
        setSubmitError(
          serverMsg ||
            "Too many contact messages. Please wait a minute before trying again.",
        );
      } else {
        setSubmitError(
          serverMsg || "Could not send your message. Please try again.",
        );
      }
    }
  };

  return (
    <main
      id="contactTarget"
      className="px-1 md:px-2 lg:px-[5em] grid  lg:grid-cols-2 gap-10 py-20 bg-responsibility"
    >
      <section className="w-full">
        <iframe
          title="City University Bangladesh Location"
          className="w-full min-h-[280px] sm:min-h-[400px] lg:min-h-full border shadow-lg rounded-xl overflow-hidden"
          src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3648.4657014916597!2d90.30716657483124!3d23.873099478586848!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3755c2102dc1cd51%3A0x6f95e92193fc8978!2sCity%20University%20Bangladesh!5e0!3m2!1sen!2sbd!4v1715442173691!5m2!1sen!2sbd"
          allowFullScreen={true}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        ></iframe>
      </section>
      <section className="w-full border bg-white rounded-xl shadow-sm overflow-hidden">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="p-5 lg:p-8 xl:p-12 flex flex-col gap-5"
        >
          <section className="flex flex-col sm:flex-row items-start gap-4">
            <div className="w-full">
              <label htmlFor="name" className="font-semibold block mb-1">
                Name
              </label>
              <input
                className={`border px-4 py-3 w-full bg-header/10 rounded-md ${
                  fieldErrors.name ? "border-red-500" : ""
                }`}
                type="text"
                id="name"
                name="name"
                maxLength={CONTACT_LIMITS.nameMax}
                autoComplete="name"
                onChange={handleChange}
                placeholder="Enter your name"
                aria-invalid={Boolean(fieldErrors.name) || undefined}
                required
                value={formData.name}
              />
              {fieldErrors.name && (
                <p role="alert" className="mt-1 text-xs font-semibold text-red-600">
                  {fieldErrors.name}
                </p>
              )}
            </div>

            <div className="w-full">
              <label htmlFor="email" className="font-semibold block mb-1">
                Email
              </label>
              <input
                className={`border px-4 py-3 w-full bg-header/10 rounded-md ${
                  fieldErrors.email ? "border-red-500" : ""
                }`}
                type="email"
                id="email"
                name="email"
                maxLength={CONTACT_LIMITS.emailMax}
                autoComplete="email"
                onChange={handleChange}
                placeholder="Enter your email"
                aria-invalid={Boolean(fieldErrors.email) || undefined}
                required
                value={formData.email}
              />
              {fieldErrors.email && (
                <p role="alert" className="mt-1 text-xs font-semibold text-red-600">
                  {fieldErrors.email}
                </p>
              )}
            </div>
          </section>
          <div className="w-full">
            <label htmlFor="subject" className="font-semibold block mb-1">
              Subject
            </label>
            <input
              className={`px-4 py-3 border w-full bg-header/10 rounded-md ${
                fieldErrors.subject ? "border-red-500" : ""
              }`}
              type="text"
              id="subject"
              name="subject"
              maxLength={CONTACT_LIMITS.subjectMax}
              onChange={handleChange}
              placeholder="Subject"
              aria-invalid={Boolean(fieldErrors.subject) || undefined}
              required
              value={formData.subject}
            />
            {fieldErrors.subject && (
              <p role="alert" className="mt-1 text-xs font-semibold text-red-600">
                {fieldErrors.subject}
              </p>
            )}
          </div>

          <div className="w-full">
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="message" className="font-semibold">
                Message
              </label>
              <span className="text-xs text-slate-500">
                {formData.message.length}/{CONTACT_LIMITS.messageMax}
              </span>
            </div>
            <textarea
              className={`border px-4 py-3 bg-header/10 w-full rounded-md ${
                fieldErrors.message ? "border-red-500" : ""
              }`}
              rows={12}
              id="message"
              name="message"
              maxLength={CONTACT_LIMITS.messageMax}
              onChange={handleChange}
              placeholder="Enter your message"
              aria-invalid={Boolean(fieldErrors.message) || undefined}
              required
              value={formData.message}
            ></textarea>
            {fieldErrors.message && (
              <p role="alert" className="mt-1 text-xs font-semibold text-red-600">
                {fieldErrors.message}
              </p>
            )}
          </div>
          <div className="flex justify-center">
            <button
              type="submit"
              disabled={isLoading}
              className="bg-header flex items-center justify-center gap-3 px-4 py-2.5 rounded-md hover:bg-header-hover disabled:opacity-60 trans"
            >
              <h1 className="font-bold text-white">
                {isLoading ? "Sending..." : "Send"}
              </h1>
              <FontAwesomeIcon className="text-white" icon={faPaperPlane} />
            </button>
          </div>
          {submitError && (
            <p role="alert" className="font-semibold text-red-600 text-center">
              {submitError}
            </p>
          )}
          {isSuccess && (
            <p className="font-semibold text-emerald-700 text-center">
              Message sent.
            </p>
          )}
        </form>
      </section>
    </main>
  );
}
