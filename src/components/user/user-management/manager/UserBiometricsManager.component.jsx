import React, { useState, useEffect } from 'react';

import { FormGroup, FormControlLabel, Switch } from '@mui/material';
import { Alert, Spinner } from '@link-loom/react-sdk';

import UserBiometricsPreview from '../preview/UserBiometricsPreview.component';
import UserManagementEdit from '../edit/UserManagementEdit.component';
import { userManagerAlertConfigsOf, userManagerCopyOf } from './user-manager.copy';

const UserBiometricsManager = (props) => {
  const { entityState, entityRef, relatedEntities, loadingState, apiKey, environment, locale = 'en' } = props;
  const copy = userManagerCopyOf(locale);
  const defaultAlertConfigs = userManagerAlertConfigsOf(copy);
  const [isEditMode, setIsEditMode] = useState(false);
  const [showDialog, setShowDialog] = useState(null);
  const [dialogConfigs, setDialogConfigs] = useState(null);

  const handleEditChange = () => {
    setIsEditMode((prevEditMode) => !prevEditMode);
  };

  const dialogOnConfirmed = (isConfirmed) => {
    switch (dialogConfigs.currentAction) {
      case 'updated':
        setIsEditMode(isConfirmed);
        break;

      default:
        break;
    }

    setShowDialog(false);
  };

  const onUpdatedEntity = (action, updatedEntity) => {
    if (!updatedEntity) {
      setDialogConfigs(defaultAlertConfigs.error);
      setShowDialog(true);
      return;
    }

    switch (action) {
      case 'update':
        entityState.setEntity((prevUserData) => ({
          ...prevUserData,
          ['user_management']: updatedEntity,
        }));
        setDialogConfigs(defaultAlertConfigs.success);
        setShowDialog(true);
        break;

      default:
        break;
    }
  };

  useEffect(() => {
    if (entityState === false) {
      loadingState.setIsLoading(false);
    }
  }, [entityState]);

  return (
    <section className="veripass-container-fluid">
      {loadingState.isLoading ? (
        <Spinner />
      ) : (
        <>
          <header className="veripass-d-flex veripass-flex-row veripass-justify-content-end">
            <section className="veripass-d-flex veripass-align-items-sm-baseline">
              <FormGroup>
                <FormControlLabel
                  control={<Switch checked={isEditMode} onChange={handleEditChange} name="editmode" />}
                  label={copy.common.editMode}
                />
              </FormGroup>
            </section>
          </header>

          <section className="content">
            {isEditMode ? (
              <UserManagementEdit
                entity={entityState?.entity[entityRef]}
                apiKey={apiKey}
                environment={environment}
                onUpdatedEntity={onUpdatedEntity}
              />
            ) : (
              <UserBiometricsPreview
                entity={entityState?.entity[entityRef]}
                apiKey={apiKey}
                environment={environment}
                locale={locale}
              />
            )}
          </section>
        </>
      )}

      {showDialog === true && <Alert config={dialogConfigs} setConfirm={dialogOnConfirmed} />}
    </section>
  );
};

export default UserBiometricsManager;
