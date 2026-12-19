import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Spinner } from '@link-loom/react-sdk';
import { Accordion, AccordionDetails, AccordionSummary, Typography } from '@mui/material';

import { ExpandMore as ExpandMoreIcon } from '@mui/icons-material';

import { userManagerCopyOf } from '../manager/user-manager.copy';
import CheckIcon from '@mui/icons-material/Check';

const UserBiometricsPreview = ({ entity, setIsOpen, isPopupContext, locale = 'en' }) => {
  const copy = userManagerCopyOf(locale);
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const handleChange = (panel) => (event, isExpanded) => {
    setExpanded(isExpanded ? panel : false);
  };

  const confirmOnClick = async () => {
    setIsOpen(false);
    navigate(`/client/users/management/${entity?.id}`);
  };

  const closeOnClick = async () => {
    setIsOpen(false);
  };

  useEffect(() => {
    setIsLoading(false);
  }, [entity]);

  return (
    <section className="card-body veripass-p-0">
      {isLoading ? (
        <Spinner />
      ) : (
        <>
          <Accordion expanded={expanded === 'panel1'} onChange={handleChange('panel1')}>
            <AccordionSummary
              expandIcon={<ExpandMoreIcon />}
              aria-controls="panel1bh-content"
              id="panel1bh-header"
            >
              <Typography sx={{ width: '33%', flexShrink: 0 }}>{copy.biometrics.idDocument.title}</Typography>
              <Typography sx={{ color: 'text.secondary' }}>{copy.biometrics.idDocument.subtitle}</Typography>
            </AccordionSummary>
            <AccordionDetails>
              <Typography>{copy.biometrics.idDocument.description}</Typography>
            </AccordionDetails>
          </Accordion>
          <Accordion expanded={expanded === 'panel2'} onChange={handleChange('panel2')}>
            <AccordionSummary
              expandIcon={<ExpandMoreIcon />}
              aria-controls="panel2bh-content"
              id="panel2bh-header"
            >
              <Typography sx={{ width: '33%', flexShrink: 0 }}>{copy.biometrics.selfie.title}</Typography>
              <Typography sx={{ color: 'text.secondary' }}>{copy.biometrics.selfie.subtitle}</Typography>
            </AccordionSummary>
            <AccordionDetails>
              <Typography>{copy.biometrics.selfie.description}</Typography>
            </AccordionDetails>
          </Accordion>
          <Accordion expanded={expanded === 'panel3'} onChange={handleChange('panel3')}>
            <AccordionSummary
              expandIcon={<ExpandMoreIcon />}
              aria-controls="panel3bh-content"
              id="panel3bh-header"
            >
              <Typography sx={{ width: '33%', flexShrink: 0 }}>{copy.biometrics.fingerprints.title}</Typography>
              <Typography sx={{ color: 'text.secondary' }}>{copy.biometrics.fingerprints.subtitle}</Typography>
            </AccordionSummary>
            <AccordionDetails>
              <Typography>{copy.biometrics.fingerprints.description}</Typography>
            </AccordionDetails>
          </Accordion>
          <Accordion expanded={expanded === 'panel4'} onChange={handleChange('panel4')}>
            <AccordionSummary
              expandIcon={<ExpandMoreIcon />}
              aria-controls="panel4bh-content"
              id="panel4bh-header"
            >
              <Typography sx={{ width: '33%', flexShrink: 0 }}>{copy.biometrics.voice.title}</Typography>
              <Typography sx={{ color: 'text.secondary' }}>{copy.biometrics.voice.subtitle}</Typography>
            </AccordionSummary>
            <AccordionDetails>
              <Typography>{copy.biometrics.voice.description}</Typography>
            </AccordionDetails>
          </Accordion>
          <Accordion expanded={expanded === 'panel5'} onChange={handleChange('panel5')}>
            <AccordionSummary
              expandIcon={<ExpandMoreIcon />}
              aria-controls="panel5bh-content"
              id="panel5bh-header"
            >
              <Typography sx={{ width: '33%', flexShrink: 0 }}>{copy.biometrics.signature.title}</Typography>
              <Typography sx={{ color: 'text.secondary' }}>{copy.biometrics.signature.subtitle}</Typography>
            </AccordionSummary>
            <AccordionDetails>
              <Typography>{copy.biometrics.signature.description}</Typography>
            </AccordionDetails>
          </Accordion>
        </>
      )}
      {isPopupContext && (
        <section className="veripass-d-flex veripass-justify-content-center veripass-mt-4 veripass-pb-3">
          <button
            title="Submit"
            type="submit"
            className="btn btn btn-white btn-action veripass-mx-2"
            onClick={closeOnClick}
          >
            <CheckIcon fontSize="small" /> {copy.common.close}
          </button>
          <button
            title="Edit user"
            type="submit"
            className="btn btn-soft-success btn-action veripass-mx-2"
            onClick={confirmOnClick}
          >
            <CheckIcon fontSize="small" /> {copy.common.editUser}
          </button>
        </section>
      )}
    </section>
  );
};

export default UserBiometricsPreview;
