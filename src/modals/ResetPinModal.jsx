import React, { useRef, useState } from "react";
import AppModal from "../components/Modal/AppModal";
import { Field, Form, Formik } from "formik";
import {
  ComboSelect,
  Input,
  Password,
  PinInput,
  TextArea,
} from "../components/Fields";
import Button from "../components/bits/Button";
import * as Yup from "yup";

export default function ResetPinModal({ modal, closeModal }) {
  const formRef = useRef();
  const [error, setError] = useState();
  const [pin, setPin] = useState();

  const initialValues = {
    otp: "",
    new_pin: "",
    confirm_pin: "",
  };

  const validateSchema = Yup.object().shape({
    otp: Yup.string().required("OTP is required!"),
    new_pin: Yup.string()
      .required("PIN is required!")
      .length(6, "PIN must be exactly 6 digits"),
    confirm_pin: Yup.string()
      .required("Please confirm your PIN!")
      .oneOf([Yup.ref("new_pin")], "PINs do not match"),
  });

  return (
    <AppModal
      modalState={modal}
      heading="Reset PIN"
      desc="Provide the required info below to reset your PIN."
      closeModal={closeModal}
      walletBalance={false}
    >
      <Formik
        innerRef={formRef}
        initialValues={initialValues}
        validationSchema={validateSchema}
        onSubmit={() => { }}
      >
        {({ isSubmitting, isValid }) => (
          <div className="flex-[1] py-[0]">
            <Form className="mt-6 space-y-4">
              <Input
                error={error}
                showError={error}
                label="Enter OTP"
                type="number"
                name="otp"
                placeHolder="Enter otp"
              />

              <PinInput
                name="new_pin"
                label="Enter New 6-digit PIN"
                numInputs={6}
              />
              <PinInput
                name="confirm_pin"
                label="Confirm New 6-digit PIN"
                numInputs={6}
              />

              <Button
                text="UPDATE"
                background="#F58220"
                color="#ffffff"
                style={{ flexDirection: "row-reverse", marginTop: "2rem" }}
                height="50px"
                fontSize="13px"
              />
            </Form>
          </div>
        )}
      </Formik>
    </AppModal>
  );
}
