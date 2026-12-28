import React, { useState, useEffect } from 'react';
import { VeripassLayout } from '@components/shared/layouts/VeripassLayout';
import { VeripassUserVerificationStatus } from '@components/user/verify/VeripassUserVerificationStatus';

import styled from 'styled-components';
import { Card } from '@components/shared/styling/Card';
import { KarlaTypography } from '@components/shared/styling/KarlaTypography';
import { Box, Avatar, Grid, Typography, MenuList, ListItemIcon, IconButton, Menu, MenuItem, Paper } from '@mui/material';
import { MoreVert as MoreVertIcon, Edit as EditIcon } from '@mui/icons-material';

import { floatingPaperOf } from '@components/auth/access/shared/access-theme';
import { THEME_COLORS } from '@constants/theme';
import { useUrlErrorHandler } from '@hooks/useUrlErrorHandler';
import { useAuth } from '@hooks/useAuth.hook';

import '@styles/fonts.css';
import '@styles/styles.css';

import defaultCover from '@assets/cover/cover-11.jpg';
import defaultAvatar from '@assets/characters/character-unknown.svg';

const PAPER = floatingPaperOf({ surface: THEME_COLORS.surfacePrimary, ink: THEME_COLORS.textPrimary });

const ProfileIdentityFullName = styled(KarlaTypography)`
  font-size: 1.5rem;
  font-weight: bold;
  margin-bottom: 0;
`;

const ProfileIdentityBio = styled(Typography)`
  color: var(--veripass-ui-text-secondary, #646b71) !important;
  font-size: 0.9rem;
  margin-top: 4px;
`;

export const VeripassOrganizationProfilePreview = ({
  ui = {
    profilePhoto: {
      height: '75',
    },
  },
  redirectUrl = '',
  environment = 'production',
  apiKey = '',
  isPopupContext = false,
  veripassIdentity = {},
  veripassId = '',
  itemOnAction = () => {},
}) => {
  // Hooks
    const { showErrorFromUrl } = useUrlErrorHandler();
  const authProvider = useAuth();

  // UI States
  const [internalVeripassIdentity, setInternalVeripassIdentity] = useState(null);
  const [coverUrl, setCoverUrl] = useState(null);
  const [avatarUrl, setAvatarUrl] = useState(null);
  const [isEditable, setIsEditable] = useState(false);
  const [anchorEl, setAnchorEl] = React.useState(null);
  const hasExternal = veripassIdentity && Object.keys(veripassIdentity).length > 0;
  const identity = hasExternal ? veripassIdentity : internalVeripassIdentity;
  const open = Boolean(anchorEl);

  // Fixed Variables
  const phone = identity?.organization_profile?.primary_phone_number;
  const formattedPhone =
    phone?.country?.dial_code && phone?.phone_number ? `+${phone.country.dial_code} ${phone.phone_number}` : '';
  const fields = [
    { label: 'Primary Document Id', value: identity?.organization_profile?.primary_national_id?.identification },
    { label: 'Primary Email', value: identity?.organization_profile?.primary_email_address },
    { label: 'Primary Phone', value: formattedPhone },
    { label: 'Primary Address', value: identity?.organization_profile?.primary_address?.formatted_address },
  ].filter(Boolean);

  // Entity states

  const handleClick = (event) => {
    setAnchorEl(event.currentTarget);
  };
  const handleClose = () => {
    setAnchorEl(null);
  };

  const initializeComponent = async () => {
    showErrorFromUrl();
  };

  useEffect(() => {
    if (
      veripassIdentity &&
      Object.keys(veripassIdentity).length > 0 &&
      veripassIdentity?.identity !== internalVeripassIdentity?.identity
    ) {
      setInternalVeripassIdentity(veripassIdentity);
    }
  }, [veripassIdentity]);

  useEffect(() => {
    if (identity && Object.keys(identity).length > 0) {
      setCoverUrl(identity.organization_profile?.profile_ui_settings?.cover_picture_url || defaultCover);
      setAvatarUrl(identity.organization_profile?.profile_ui_settings?.profile_picture_url || defaultAvatar);
    }
  }, [identity]);

  useEffect(() => {
    initializeComponent();
  }, []);

  return (
    <>
      <VeripassLayout isPopupContext={isPopupContext} ui={{ showLogo: true, vertical: 'bottom', alignment: 'end' }}>
        <Card style={{ padding: '2rem', position: 'relative', overflow: 'hidden' }}>
          <header
            className="profile-header veripass-position-relative veripass-rounded-3"
            style={{ background: `url(${coverUrl}) center/cover no-repeat` }}
          >
            <section className="profile-info-container veripass-row veripass-justify-content-between">
              <section className="veripass-col-10 veripass-d-flex">
                <article className="avatar-wrapper veripass-mx-4">
                  <Avatar src={avatarUrl} sx={{ width: 98, height: 98, bgcolor: 'var(--veripass-ui-bg-surface, #fff)' }} alt="User avatar" />
                </article>
                <article className="profile-info veripass-d-flex veripass-align-items-end veripass-flex-fill veripass-overflow-hidden">
                  <div className="veripass-d-flex veripass-flex-column  veripass-w-100">
                    <ProfileIdentityFullName as="h5" style={{ marginBottom: 0 }} className="veripass-text-truncate veripass-w-100">
                      <strong>{identity?.organization_profile?.display_name}</strong>
                    </ProfileIdentityFullName>
                    {identity?.organization_profile?.bio && (
                      <ProfileIdentityBio as="body2" style={{ fontWeight: '300' }}>
                        {identity?.organization_profile?.bio}
                      </ProfileIdentityBio>
                    )}
                  </div>
                </article>
              </section>

              <section className="profile-actions veripass-col-2 veripass-justify-content-end">
                <IconButton
                  aria-label="more"
                  id="long-button"
                  aria-controls={open ? 'long-menu' : undefined}
                  aria-expanded={open ? 'true' : undefined}
                  aria-haspopup="true"
                  onClick={handleClick}
                >
                  <MoreVertIcon />
                </IconButton>
                <Menu
                  id="long-menu"
                  MenuListProps={{
                    'aria-labelledby': 'long-button',
                  }}
                  anchorEl={anchorEl}
                  open={open}
                  onClose={handleClose}
                  slotProps={{
                    paper: {
                      sx: { ...PAPER, maxHeight: 48 * 4.5, width: '20ch' },
                    },
                  }}
                >
                  <MenuList>
                    <MenuItem
                      onClick={() => {
                        itemOnAction('edit');
                      }}
                    >
                      <ListItemIcon>
                        <EditIcon fontSize="small" />
                      </ListItemIcon>
                      <Typography variant="inherit">Edit</Typography>
                    </MenuItem>
                  </MenuList>
                </Menu>
              </section>
            </section>
          </header>

          <main className="profile-content">
            <Typography variant="h6">{identity?.display_name}</Typography>
            <Typography variant="caption" sx={{ color: THEME_COLORS.textSecondary }} gutterBottom>
              {identity?.bio}
            </Typography>

            <section>
              <Box component="dl" sx={{ m: 0 }}>
                <Grid container spacing={3} component="div">
                  <Grid item xs={12} md={6}>
                    <Typography variant="body1">
                      <strong>Universal Veripass ID</strong>
                    </Typography>
                  </Grid>
                  <Grid item xs={6}>
                    <div>
                      <Typography variant="body1" style={{ marginBottom: 0 }}>
                        <strong>{identity?.identity}</strong>
                      </Typography>
                      <Typography style={{ marginBottom: 0, color: 'var(--veripass-ui-text-secondary, #646b71) !important' }} sx={{ color: 'var(--veripass-ui-text-secondary, #646b71) !important' }}>
                        https://me.veripass.com.co/{identity?.organization_profile?.slug}
                      </Typography>
                    </div>
                  </Grid>
                </Grid>
              </Box>
            </section>

            <section style={{ marginTop: '3rem' }}>
              <Box component="dl" sx={{ m: 0 }}>
                <Grid container spacing={3} component="div">
                  {fields.map(({ label, value }) => (
                    <Grid item xs={12} md={6} key={label}>
                      <Box component="dt" sx={{ display: 'flex', alignItems: 'between', mb: 0 }}>
                        <Typography
                          variant="body2"
                          color="textSecondary"
                          sx={{
                            color: THEME_COLORS.textSecondary,
                            fontSize: '0.875rem',
                            textTransform: 'none',
                            mr: 1,
                            mb: 0,
                          }}
                          style={{ marginBottom: 0 }}
                        >
                          {label}
                        </Typography>

                        {/* <SnapData dataKey={label} dataValue={value} /> */}
                      </Box>
                      <Box component="dd" sx={{ m: 0 }}>
                        <Typography variant="body1" style={{ color: 'var(--veripass-ui-text-primary, #363636)' }}>
                          <strong>{value}</strong>
                        </Typography>
                      </Box>
                    </Grid>
                  ))}
                </Grid>
              </Box>
            </section>

            <section style={{ marginTop: '5rem' }}>
              <VeripassUserVerificationStatus entity={identity} sx={{ mt: 2 }} />
            </section>
          </main>

          {isEditable && (
            <FooterNotice>
              <Typography variant="caption">* Este es tu perfil. Puedes editar tus datos desde la configuración.</Typography>
            </FooterNotice>
          )}
        </Card>
      </VeripassLayout>
    </>
  );
};
