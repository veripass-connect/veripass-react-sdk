import React, { useState, useEffect } from 'react';

import { FormGroup, FormControlLabel, Switch } from '@mui/material';
import { Alert, Spinner } from '@link-loom/react-sdk';

import UserInformationSensitivePreview from '../preview/UserInformationSensitivePreview.component';
import UserInformationSensitiveEdit from '../edit/UserInformationSensitiveEdit.component';

const defaultAlertConfigs = {
  success: {
    title: 'Success',
    description: 'Operation completed successfully, do you want to continue editing?',
    typeIcon: 'success',
    confirmButtonText: 'Yes, continue editing',
    cancelButtonText: 'No',
    cancelButtonClass: 'btn btn-white',
    showCancelButton: true,
    currentAction: 'updated',
  },
  error: {
    title: 'Error',
    description: 'Something was wrong while executing action.',
    typeIcon: 'error',
    confirmButtonText: 'Exit',
    cancelButtonText: 'Try again',
    cancelButtonClass: 'btn btn-white',
    showCancelButton: true,
    currentAction: 'updated',
  },
};

const UserInformationSensitiveManager = (props) => {
  const { entityState, entityRef, relatedEntities, loadingState, apiKey, environment } = props;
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
          [entityRef]: updatedEntity,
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
                  label="Edit mode"
                />
              </FormGroup>
            </section>
          </header>

          <section className="content">
            {isEditMode ? (
              <UserInformationSensitiveEdit
                entity={entityState?.entity[entityRef]}
                fullEntity={entityState?.entity}
                entityId={entityState?.entity?.id}
                apiKey={apiKey}
                environment={environment}
                onUpdatedEntity={onUpdatedEntity}
              />
            ) : (
              <UserInformationSensitivePreview
                entity={entityState?.entity[entityRef]}
                apiKey={apiKey}
                environment={environment}
              />
            )}
          </section>
        </>
      )}

      {showDialog === true && <Alert config={dialogConfigs} setConfirm={dialogOnConfirmed} />}
    </section>
  );
};

export default UserInformationSensitiveManager;
