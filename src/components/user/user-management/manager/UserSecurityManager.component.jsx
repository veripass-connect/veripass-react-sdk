import React, { useState, useEffect } from 'react';

import { FormGroup, FormControlLabel, Switch } from '@mui/material';
import { Alert, Spinner } from '@link-loom/react-sdk';

import UserSecurityPreview from '../preview/UserSecurityPreview.component';

const UserSecurityManager = (props) => {
  const { entityState, entityRef, relatedEntities, loadingState, apiKey, environment, locale = 'en' } = props;

  useEffect(() => {
    if (entityState === false) {
      loadingState.setIsLoading(false);
    }
  }, [entityState]);

  return (
    <section className="container-fluid">
      {loadingState.isLoading ? (
        <Spinner />
      ) : (
        <>
          <header className="d-flex flex-row justify-content-end"></header>

          <section className="content">
            <UserSecurityPreview
              entity={entityState?.entity[entityRef]}
              apiKey={apiKey}
              environment={environment}
              locale={locale}
            />
          </section>
        </>
      )}
    </section>
  );
};

export default UserSecurityManager;
