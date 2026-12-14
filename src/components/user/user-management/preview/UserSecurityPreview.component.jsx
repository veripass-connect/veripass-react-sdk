import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Spinner } from '@link-loom/react-sdk';
import { Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper } from '@mui/material';

import { userManagerCopyOf } from '../manager/user-manager.copy';

const UserSecurityPreview = ({ entity, setIsOpen, isPopupContext, locale = 'en' }) => {
  const copy = userManagerCopyOf(locale);
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [rows, setRows] = useState([]);

  const confirmOnClick = async () => {
    setIsOpen(false);
    navigate(`/client/users/management/${entity?.id}`);
  };

  const closeOnClick = async () => {
    setIsOpen(false);
  };

  const formatPhoneNumber = (phoneData) => {
    if (!phoneData || !phoneData.entry) return '';

    const { entry } = phoneData;

    if (typeof entry === 'object' && entry?.country?.dial_code && entry.phone_number) {
      return `+${entry?.country?.dial_code} ${entry.phone_number}`;
    }

    if (entry.international_phone_number) {
      return entry.international_phone_number;
    }

    return typeof entry === 'string' ? entry : '';
  };

  useEffect(() => {
    setIsLoading(false);
    console.log(entity);

    setRows([
      {
        title: copy.security.password,
        value: <button className="btn btn-dark">{copy.security.resetPassword}</button>,
      },
      { title: copy.security.securityQuestions, value: entity?.security_questions || '-' },
      { title: copy.security.failedLoginAttempts, value: entity?.failed_login_attempts || '0' },
      { title: copy.security.accountLocked, value: entity?.is_account_locked ? copy.security.yes : copy.security.no },
      {
        title: copy.security.twoFactorEnabled,
        value: entity?.two_factor_enabled ? copy.security.yes : copy.security.notConfigured,
      },
    ]);
  }, [entity, locale]);

  useEffect(() => {
    console.log('rows', rows);
  }, [rows]);

  useEffect(() => {
    console.log('UserSecurityPreview component mounted');

    return () => {
      console.log('UserSecurityPreview component unmounted');
    };
  }, []);

  return (
    <section className="card-body p-0">
      {isLoading ? (
        <Spinner />
      ) : (
        <>
          <TableContainer component={Paper}>
            <Table aria-label="simple table">
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.title} sx={{ '&:last-child td, &:last-child th': { border: 0 } }}>
                    <TableCell component="th" scope="row" variant="head">
                      {row.title}
                    </TableCell>
                    <TableCell align="right">{row.value}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </>
      )}
      {isPopupContext && (
        <section className="d-flex justify-content-center mt-4 pb-3">
          <button
            title="Submit"
            type="submit"
            className="btn btn btn-white btn-action mx-2"
            onClick={closeOnClick}
          >
            <i className="bi bi-check"></i> {copy.common.close}
          </button>
          <button
            title="Edit user"
            type="submit"
            className="btn btn-soft-success btn-action mx-2"
            onClick={confirmOnClick}
          >
            <i className="bi bi-check"></i> {copy.common.editUser}
          </button>
        </section>
      )}
    </section>
  );
};

export default UserSecurityPreview;
